import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useColors } from '../../context/ThemeContext';
import * as API from '../../services/endpoints';
import { showError, showSuccess } from '../../utils/toast';

// Add a new product, or edit one when route.params.product is given
export default function ProductFormScreen({ route, navigation }) {
  const colors = useColors();
  const existing = route.params?.product;

  const [form, setForm] = useState({
    name: existing?.name || '',
    brand: existing?.brand || '',
    category: existing?.category || '',
    price: existing ? String(existing.price) : '',
    originalPrice: existing?.originalPrice ? String(existing.originalPrice) : '',
    stock: existing ? String(existing.stock) : '',
    image: existing?.images?.[0] || '',
    description: existing?.description || '',
    isFeatured: existing?.isFeatured || false,
    isTrending: existing?.isTrending || false,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.category.trim()) e.category = 'Category is required';
    if (!(Number(form.price) > 0)) e.price = 'Enter a price above 0';
    if (form.originalPrice && !(Number(form.originalPrice) > 0)) e.originalPrice = 'Enter a valid price';
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0 || form.stock === '') e.stock = 'Enter a whole number';
    if (form.image && !/^https?:\/\/\S+$/.test(form.image.trim())) e.image = 'Must be an http(s) URL';
    return e;
  };

  const save = async () => {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description.trim(),
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
    };
    if (form.originalPrice) body.originalPrice = Number(form.originalPrice);
    // Keep any extra images an existing product already has; replace only the first one
    if (form.image.trim()) body.images = [form.image.trim(), ...(existing?.images?.slice(1) || [])];

    setSaving(true);
    try {
      if (existing) await API.updateProduct(existing._id, body);
      else await API.createProduct(body);
      showSuccess(existing ? 'Product updated' : 'Product added');
      navigation.goBack();
    } catch (err) {
      showError('Save failed', err.message);
      setSaving(false);
    }
  };

  const toggle = (label, key) => (
    <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-card px-4 py-3">
      <Text className="text-base text-ink">{label}</Text>
      <Switch value={form[key]} onValueChange={set(key)} trackColor={{ true: colors.brand }} />
    </View>
  );

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="p-5 pb-10" keyboardShouldPersistTaps="handled">
        <Input label="Name *" value={form.name} onChangeText={set('name')} error={errors.name} autoCapitalize="words" />
        <View className="flex-row gap-3">
          <Input className="flex-1" label="Brand" value={form.brand} onChangeText={set('brand')} autoCapitalize="words" />
          <Input className="flex-1" label="Category *" value={form.category} onChangeText={set('category')} error={errors.category} autoCapitalize="words" />
        </View>
        <View className="flex-row gap-3">
          <Input className="flex-1" label="Price (₹) *" keyboardType="numeric" value={form.price} onChangeText={set('price')} error={errors.price} />
          <Input className="flex-1" label="MRP (₹)" placeholder="for discount" keyboardType="numeric" value={form.originalPrice} onChangeText={set('originalPrice')} error={errors.originalPrice} />
        </View>
        <Input label="Stock *" keyboardType="number-pad" value={form.stock} onChangeText={set('stock')} error={errors.stock} />
        <Input label="Image URL" placeholder="https://..." value={form.image} onChangeText={set('image')} error={errors.image} />
        <Input label="Description" value={form.description} onChangeText={set('description')} multiline autoCapitalize="sentences" />
        {toggle('Featured on Home', 'isFeatured')}
        {toggle('Trending', 'isTrending')}
        <Button title={existing ? 'Save Changes' : 'Add Product'} icon="checkmark-circle-outline" onPress={save} loading={saving} className="mt-2" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
