import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { validateLogin } from '../../utils/validation';
import { showError, showSuccess } from '../../utils/toast';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async () => {
    const found = validateLogin(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await login(form.email, form.password);
      showSuccess('Welcome back!');
    } catch (err) {
      showError('Login failed', err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue shopping">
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
        placeholder="Your password"
        secure
        value={form.password}
        onChangeText={set('password')}
        error={errors.password}
        onSubmitEditing={submit}
      />

      <Pressable onPress={() => navigation.navigate('ForgotPassword')} className="mb-6 self-end">
        <Text className="text-sm font-semibold text-brand">Forgot password?</Text>
      </Pressable>

      <Button title="Log In" onPress={submit} loading={loading} />

      <View className="mt-8 flex-row justify-center">
        <Text className="text-ink-muted">Don't have an account? </Text>
        <Pressable onPress={() => navigation.navigate('Signup')}>
          <Text className="font-semibold text-brand">Sign up</Text>
        </Pressable>
      </View>

      <Text className="mt-6 text-center text-xs text-ink-muted">Demo: demo@shop.com / 123456</Text>
    </AuthLayout>
  );
}
