import { useState } from 'react';
import { Text, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import Input from '../../components/Input';
import Button from '../../components/Button';
import * as API from '../../services/endpoints';
import { validateEmail } from '../../utils/validation';
import { showError, showSuccess } from '../../utils/toast';

// Step 1: enter email → backend creates a reset token.
// Step 2: enter token + new password.
// There is no email service, so in development the backend returns the token
// and we pre-fill it (in production it would be emailed).
export default function ForgotPasswordScreen({ navigation }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const requestReset = async () => {
    const emailError = validateEmail(email);
    setErrors({ email: emailError });
    if (emailError) return;

    setLoading(true);
    try {
      const res = await API.forgotPassword(email.trim());
      if (res.resetToken) setToken(res.resetToken);
      showSuccess('Check your email', res.message);
      setStep(2);
    } catch (err) {
      showError('Request failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  const doReset = async () => {
    const found = {};
    if (!token.trim()) found.token = 'Reset code is required';
    if (password.length < 6) found.password = 'At least 6 characters';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await API.resetPassword(token.trim(), password);
      showSuccess('Password updated', 'Please log in with your new password');
      navigation.navigate('Login');
    } catch (err) {
      showError('Reset failed', err.message);
      setLoading(false);
    }
  };

  if (step === 1) {
    return (
      <AuthLayout title="Forgot password?" subtitle="Enter your email and we'll send you a reset code">
        <Input
          label="Email"
          icon="mail-outline"
          placeholder="you@example.com"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          onSubmitEditing={requestReset}
        />
        <Button title="Send Reset Code" onPress={requestReset} loading={loading} className="mt-2" />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset password" subtitle={`Enter the code sent to ${email} and choose a new password`}>
      {token ? (
        <View className="mb-4 rounded-xl bg-amber-500/15 p-3">
          <Text className="text-xs text-amber-500">Demo mode: the reset code was filled in for you.</Text>
        </View>
      ) : null}
      <Input label="Reset code" icon="key-outline" value={token} onChangeText={setToken} error={errors.token} />
      <Input
        label="New password"
        icon="lock-closed-outline"
        placeholder="At least 6 characters"
        secure
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        onSubmitEditing={doReset}
      />
      <Button title="Update Password" onPress={doReset} loading={loading} className="mt-2" />
    </AuthLayout>
  );
}
