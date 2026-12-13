import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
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
import { clearAuthError } from "../store/auth/authSlice";
import { loginUser } from "../store/auth/authThunk";
import { useAppDispatch, useAppSelector } from "../store/hooks";

function getDashboardRoute(role: string) {
  return role.toUpperCase() === "CUSTOMER"
    ? "/(customer)/dashboard"
    : "/(public)/(tabs)/home/home";
}

export default function LoginScreen() {
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectApiAuthLoading);
  const authError = useAppSelector(selectApiAuthError);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const handleLogin = async () => {
    const normalizedPhone = phone.trim();
    const nextPhoneError = normalizedPhone ? "" : "Enter your phone number";
    setPhoneError(nextPhoneError);
    if (nextPhoneError) return;

    dispatch(clearAuthError());
    try {
      const result = await dispatch(
        loginUser({ phone: normalizedPhone }),
      ).unwrap();
      router.replace(getDashboardRoute(result.user.role));
    } catch (error) {
      Alert.alert(
        "Login failed",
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
          accessibilityLabel="Back to home"
          style={styles.backButton}
          onPress={() => router.replace("/(public)/(tabs)/home/home")}
        >
          <Ionicons name="arrow-back" size={20} color="#333" />
        </TouchableOpacity>

        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Ionicons name="hammer" size={32} color="#fff" />
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Login with your phone number</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Phone Number</Text>
          <View
            style={[
              styles.inputContainer,
              phoneError && styles.inputContainerError,
            ]}
          >
            <Ionicons name="call-outline" size={20} color="#777" />
            <TextInput
              style={styles.input}
              placeholder="Enter your phone number"
              placeholderTextColor="#999"
              value={phone}
              onChangeText={(value) => {
                setPhone(value);
                setPhoneError("");
              }}
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          {!!phoneError && <Text style={styles.errorText}>{phoneError}</Text>}
          {!!authError && <Text style={styles.errorText}>{authError}</Text>}

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginButtonText}>Login</Text>
            )}
          </TouchableOpacity>

          <View style={styles.signupContainer}>
            <Text style={styles.signupText}>Don&apos;t have an account?</Text>
            <Link href="/(auth)/signup" asChild>
              <TouchableOpacity>
                <Text style={styles.signupLink}>Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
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
  logoContainer: { alignItems: "center", marginBottom: 40 },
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
  subtitle: { marginTop: 8, fontSize: 15, color: "#777" },
  form: { width: "100%" },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
    marginTop: 16,
  },
  inputContainer: {
    height: 52,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
  },
  inputContainerError: { borderColor: "#DC2626" },
  input: { flex: 1, marginLeft: 10, fontSize: 15, color: "#222" },
  errorText: { color: "#B91C1C", fontSize: 12, marginTop: 5 },
  loginButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
  disabledButton: { opacity: 0.6 },
  loginButtonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 25,
  },
  signupText: { color: "#777", fontSize: 14 },
  signupLink: {
    color: "#F97316",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 5,
  },
});
