import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  selectApiAuthError,
  selectApiAuthLoading,
} from "../store/auth/authSelector";
import { AccountRole, PreferredLanguage } from "../store/auth/authServices";
import { clearAuthError } from "../store/auth/authSlice";
import { registerUser } from "../store/auth/authThunk";
import { useAppDispatch, useAppSelector } from "../store/hooks";

function getDashboardRoute(role: string) {
  return role.toUpperCase() === "CUSTOMER"
    ? "/(customer)/dashboard"
    : "/(public)/(tabs)/home/home";
}

export default function OtpScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectApiAuthLoading);
  const authError = useAppSelector(selectApiAuthError);
  const params = useLocalSearchParams<{
    name: string;
    email?: string;
    phone: string;
    role: AccountRole;
    preferredLanguage: PreferredLanguage;
  }>();
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");

  const handleRegister = async () => {
    const normalizedOtp = otp.replace(/\D/g, "");
    if (normalizedOtp.length !== 6) {
      setOtpError("Enter the six-digit OTP");
      return;
    }

    setOtpError("");
    dispatch(clearAuthError());
    try {
      const result = await dispatch(
        registerUser({
          name: params.name,
          email: params.email || undefined,
          phone: params.phone,
          otp: normalizedOtp,
          role: params.role,
          preferredLanguage: params.preferredLanguage,
        }),
      ).unwrap();
      router.replace(getDashboardRoute(result.user.role));
    } catch (error) {
      Alert.alert(
        "Registration failed",
        typeof error === "string" ? error : "Something went wrong",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.content}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back to sign up"
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color="#333" />
        </TouchableOpacity>

        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Ionicons name="chatbox-ellipses" size={32} color="#fff" />
          </View>
          <Text style={styles.title}>Verify your phone</Text>
          <Text style={styles.subtitle}>Enter the OTP sent to {params.phone}</Text>
        </View>

        <TextInput
          style={[styles.otpInput, otpError && styles.otpInputError]}
          placeholder="000000"
          placeholderTextColor="#999"
          value={otp}
          onChangeText={(value) => {
            setOtp(value.replace(/\D/g, "").slice(0, 6));
            setOtpError("");
          }}
          keyboardType="number-pad"
          maxLength={6}
          textContentType="oneTimeCode"
          autoFocus
        />
        {!!otpError && <Text style={styles.errorText}>{otpError}</Text>}
        {!!authError && <Text style={styles.errorText}>{authError}</Text>}

        <TouchableOpacity
          style={[styles.registerButton, loading && styles.disabledButton]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.registerButtonText}>Create Account</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },
  backButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 56 : 24,
    left: 24,
    zIndex: 1,
    minHeight: 44,
    justifyContent: "center",
  },
  logoContainer: { alignItems: "center", marginBottom: 32 },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { fontSize: 28, fontWeight: "700", color: "#222" },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: "#777",
    textAlign: "center",
  },
  otpInput: {
    height: 58,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    fontSize: 26,
    letterSpacing: 12,
    textAlign: "center",
    color: "#222",
  },
  otpInputError: { borderColor: "#DC2626" },
  errorText: { color: "#B91C1C", fontSize: 12, marginTop: 5 },
  registerButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
  disabledButton: { opacity: 0.6 },
  registerButtonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
