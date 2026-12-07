import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useColors } from '../context/ThemeContext';
import * as API from '../services/endpoints';
import { formatDate } from '../utils/format';
import { selectionFeedback, successFeedback } from '../utils/haptics';
import { showError, showSuccess } from '../utils/toast';

function Stars({ value, size = 14, onChange }) {
  const colors = useColors();
  return (
    <View className="flex-row">
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color={colors.star} style={{ marginRight: 2 }} />;
        if (!onChange) return <View key={n}>{icon}</View>;
        return (
          <Pressable
            key={n}
            hitSlop={6}
            onPress={() => {
              selectionFeedback();
              onChange(n);
            }}
          >
            {icon}
          </Pressable>
        );
      })}
    </View>
  );
}

// Reviews list + "write / edit your review" form. `onChanged` lets the page refresh the product rating.
export default function ReviewsSection({ product, onChanged }) {
  const colors = useColors();
  const { user } = useAuth();
  const { data, loading, reload } = useAsync(() => API.getReviews(product._id), [product._id]);
  const reviews = data?.reviews || [];
  const mine = reviews.find((r) => r.user === user?._id);

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setRating(mine?.rating || 0);
    setComment(mine?.comment || '');
    setEditing(true);
  };

  const save = async () => {
    if (!rating) return showError('Please choose a star rating');
    setSaving(true);
    try {
      await API.saveReview(product._id, rating, comment.trim());
      successFeedback();
      showSuccess(mine ? 'Review updated' : 'Thanks for your review!');
      setEditing(false);
      await reload();
      onChanged?.();
    } catch (err) {
      showError('Could not save review', err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await API.deleteReview(product._id);
      showSuccess('Review deleted');
      setEditing(false);
      await reload();
      onChanged?.();
    } catch (err) {
      showError('Could not delete review', err.message);
    }
  };

  return (
    <View className="mt-8 px-5">
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-ink">Reviews</Text>
          <View className="mt-1 flex-row items-center">
            <Stars value={Math.round(product.rating)} />
            <Text className="ml-2 text-sm text-ink-muted">
              {Number(product.rating).toFixed(1)} · {product.numReviews} reviews
            </Text>
          </View>
        </View>
        {!editing && (
          <Pressable onPress={startEditing} hitSlop={8}>
            <Text className="text-sm font-semibold text-brand">{mine ? 'Edit your review' : 'Write a review'}</Text>
          </Pressable>
        )}
      </View>

      {editing && (
        <View className="mb-4 rounded-2xl bg-card p-4">
          <Text className="mb-2 text-sm font-medium text-ink-soft">Your rating</Text>
          <Stars value={rating} size={30} onChange={setRating} />
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Share your thoughts (optional)"
            placeholderTextColor={colors.inkMuted}
            multiline
            maxLength={1000}
            className="mt-4 min-h-24 rounded-xl border border-line p-3 text-base text-ink"
            style={{ textAlignVertical: 'top' }}
          />
          <View className="mt-4 flex-row gap-3">
            <View className="flex-1">
              <Button title="Cancel" variant="outline" onPress={() => setEditing(false)} />
            </View>
            <View className="flex-1">
              <Button title={mine ? 'Update' : 'Submit'} onPress={save} loading={saving} />
            </View>
          </View>
          {mine && (
            <Pressable onPress={remove} className="mt-3 self-center">
              <Text className="text-sm font-semibold text-red-500">Delete my review</Text>
            </Pressable>
          )}
        </View>
      )}

      {loading && !data ? (
        <Text className="text-sm text-ink-muted">Loading reviews…</Text>
      ) : reviews.length === 0 ? (
        <Text className="text-sm text-ink-muted">No reviews yet. Be the first!</Text>
      ) : (
        reviews.slice(0, 10).map((r) => (
          <View key={r._id} className="mb-3 rounded-2xl bg-card p-4">
            <View className="mb-1 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-brand-light">
                  <Text className="text-sm font-bold text-brand">{r.name?.[0]?.toUpperCase()}</Text>
                </View>
                <Text className="text-sm font-semibold text-ink">
                  {r.name}
                  {r.user === user?._id ? ' (you)' : ''}
                </Text>
              </View>
              <Text className="text-xs text-ink-muted">{formatDate(r.createdAt)}</Text>
            </View>
            <Stars value={r.rating} size={12} />
            {r.comment ? <Text className="mt-2 text-sm leading-5 text-ink-soft">{r.comment}</Text> : null}
          </View>
        ))
      )}
    </View>
  );
}
