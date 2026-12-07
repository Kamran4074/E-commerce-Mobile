import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { validateSignup } from '../../utils/validation';
import { showError, showSuccess } from '../../utils/toast';

export default function SignupScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async () => {
    const found = validateSignup(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      showSuccess('Account created', 'Happy shopping!');
    } catch (err) {
      showError('Sign up failed', err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Join us and start shopping in seconds">
      <Input
        label="Full name"
        icon="person-outline"
        placeholder="Your name"
        autoCapitalize="words"
        value={form.name}
        onChangeText={set('name')}
        error={errors.name}
      />
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        keyboardType="email-address"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 6 characters"
        secure
        value={form.password}
        onChangeText={set('password')}
        error={errors.password}
      />
      <Input
        label="Confirm password"
        icon="lock-closed-outline"
        placeholder="Repeat password"
        secure
        value={form.confirmPassword}
        onChangeText={set('confirmPassword')}
        error={errors.confirmPassword}
        onSubmitEditing={submit}
      />

      <Button title="Create Account" onPress={submit} loading={loading} className="mt-2" />

      <View className="mt-8 flex-row justify-center">
        <Text className="text-ink-muted">Already have an account? </Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Text className="font-semibold text-brand">Log in</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}
