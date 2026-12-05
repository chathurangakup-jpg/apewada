import { selectBookingSubmitting } from "@/app/store/bookings/bookingSelector";
import { submitBooking } from "@/app/store/bookings/bookingThunk";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import Header from "@/components/Splash/commonComponents/Header";
import ProfileDatePicker from "@/components/ProfileDatePicker";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

function getTodayDateString() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export default function BookingRequestScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useLocalSearchParams<{
    workerId?: string | string[];
    workerName?: string | string[];
    jobId?: string | string[];
    jobTitle?: string | string[];
    jobBudget?: string | string[];
    jobPreferredDate?: string | string[];
  }>();
  const workerId = Array.isArray(params.workerId)
    ? params.workerId[0]
    : params.workerId;
  const workerName = Array.isArray(params.workerName)
    ? params.workerName[0]
    : params.workerName;
  const jobId = Array.isArray(params.jobId) ? params.jobId[0] : params.jobId;
  const jobTitle = Array.isArray(params.jobTitle)
    ? params.jobTitle[0]
    : params.jobTitle;
  const jobBudget = Array.isArray(params.jobBudget)
    ? params.jobBudget[0]
    : params.jobBudget;
  const jobPreferredDate = Array.isArray(params.jobPreferredDate)
    ? params.jobPreferredDate[0]
    : params.jobPreferredDate;
  const submitting = useAppSelector(selectBookingSubmitting);
  const [scheduledDate, setScheduledDate] = useState(
    jobPreferredDate || getTodayDateString(),
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState(jobBudget || "");
  const [selectedTimeHalf, setSelectedTimeHalf] = useState<
    "morning" | "evening" | "fullDay" | null
  >(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectTimeHalf = (half: "morning" | "evening" | "fullDay") => {
    setSelectedTimeHalf(half);
    if (half === "morning") {
      setStartTime("08:00");
      setEndTime("12:00");
    } else if (half === "evening") {
      setStartTime("13:00");
      setEndTime("17:00");
    } else {
      setStartTime("08:00");
      setEndTime("17:00");
    }
  };

  const sendRequest = async () => {
    if (!workerId) {
      setValidationError("Worker information is missing. Return and select a worker.");
      return;
    }
    if (!scheduledDate) {
      setValidationError("Select your preferred date.");
      return;
    }
    const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
      setValidationError("Enter times using 24-hour HH:MM format.");
      return;
    }
    if (startTime >= endTime) {
      setValidationError("End time must be later than start time.");
      return;
    }
    if (!description.trim()) {
      setValidationError("Describe the work you need done.");
      return;
    }
    const numericBudget = Number(budget);
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      setValidationError("Enter a budget greater than zero.");
      return;
    }

    setValidationError(null);
    try {
      await dispatch(
        submitBooking({
          workerId,
          ...(jobId ? { jobId } : {}),
          scheduledDate,
          startTime,
          endTime,
          budget: numericBudget,
          description: description.trim(),
        }),
      ).unwrap();
      Alert.alert(
        "Booking request sent",
        `Your booking request was sent to ${workerName || "the worker"}.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (error) {
      const errorMessage =
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Unable to send booking request.";
      setValidationError(null);
      Alert.alert("Booking request failed", errorMessage, [{ text: "OK" }]);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Request a Booking" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Ionicons name="calendar-outline" size={24} color="#FF6B35" />
            </View>
            <View style={styles.introText}>
              <Text style={styles.title}>
                Book {workerName || "this worker"}
              </Text>
              {jobTitle ? (
                <Text style={styles.subtitle}>For: {jobTitle}</Text>
              ) : (
                <Text style={styles.subtitle}>
                  Choose a date and time for your booking request.
                </Text>
              )}
            </View>
          </View>

          <View style={styles.formCard}>
            <ProfileDatePicker
              label="Preferred date"
              value={scheduledDate}
              onChange={setScheduledDate}
              minimumDate={getStartOfToday()}
            />

            <Text style={styles.label}>Preferred time</Text>
            <View style={styles.timeHalfOptions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: selectedTimeHalf === "morning" }}
                style={[
                  styles.timeHalfOption,
                  selectedTimeHalf === "morning" && styles.timeHalfOptionSelected,
                ]}
                onPress={() => selectTimeHalf("morning")}
              >
                <Ionicons
                  name="sunny-outline"
                  size={20}
                  color={selectedTimeHalf === "morning" ? "#FF6B35" : "#6B7280"}
                />
                <View style={styles.timeHalfText}>
                  <Text style={styles.timeHalfTitle}>Morning half</Text>
                  <Text style={styles.timeHalfHours}>8:00 AM - 12:00 PM</Text>
                </View>
                {selectedTimeHalf === "morning" && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#FF6B35"
                  />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: selectedTimeHalf === "evening" }}
                style={[
                  styles.timeHalfOption,
                  selectedTimeHalf === "evening" && styles.timeHalfOptionSelected,
                ]}
                onPress={() => selectTimeHalf("evening")}
              >
                <Ionicons
                  name="partly-sunny-outline"
                  size={20}
                  color={selectedTimeHalf === "evening" ? "#FF6B35" : "#6B7280"}
                />
                <View style={styles.timeHalfText}>
                  <Text style={styles.timeHalfTitle}>Evening half</Text>
                  <Text style={styles.timeHalfHours}>1:00 PM - 5:00 PM</Text>
                </View>
                {selectedTimeHalf === "evening" && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#FF6B35"
                  />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: selectedTimeHalf === "fullDay" }}
                style={[
                  styles.timeHalfOption,
                  selectedTimeHalf === "fullDay" &&
                    styles.timeHalfOptionSelected,
                ]}
                onPress={() => selectTimeHalf("fullDay")}
              >
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={selectedTimeHalf === "fullDay" ? "#FF6B35" : "#6B7280"}
                />
                <View style={styles.timeHalfText}>
                  <Text style={styles.timeHalfTitle}>Full day</Text>
                  <Text style={styles.timeHalfHours}>8:00 AM - 5:00 PM</Text>
                </View>
                {selectedTimeHalf === "fullDay" && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#FF6B35"
                  />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Start time (24-hour HH:MM)</Text>
            <TextInput
              accessibilityLabel="Start time"
              style={styles.input}
              value={startTime}
              onChangeText={(value) => {
                setSelectedTimeHalf(null);
                setStartTime(value);
              }}
              placeholder="09:00"
              placeholderTextColor="#9CA3AF"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />

            <Text style={styles.label}>End time (24-hour HH:MM)</Text>
            <TextInput
              accessibilityLabel="End time"
              style={styles.input}
              value={endTime}
              onChangeText={(value) => {
                setSelectedTimeHalf(null);
                setEndTime(value);
              }}
              placeholder="11:00"
              placeholderTextColor="#9CA3AF"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />

            <Text style={styles.label}>Booking description</Text>
            <TextInput
              accessibilityLabel="Booking description"
              style={[styles.input, styles.descriptionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the work you need done"
              placeholderTextColor="#9CA3AF"
              multiline
              textAlignVertical="top"
              maxLength={1000}
            />

            <Text style={styles.label}>Budget (LKR)</Text>
            <TextInput
              accessibilityLabel="Booking budget"
              style={styles.input}
              value={budget}
              onChangeText={setBudget}
              placeholder="e.g. 15000"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
            />

            {!!validationError && (
              <Text style={styles.errorText}>{validationError}</Text>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              disabled={submitting}
              style={[
                styles.submitButton,
                submitting && styles.disabledButton,
              ]}
              onPress={() => void sendRequest()}
            >
              <Ionicons name="send-outline" size={18} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>
                {submitting ? "Sending request..." : "Send Booking Request"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F8FAFC",
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 16,
  },
  introCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    padding: 16,
  },
  introIcon: {
    alignItems: "center",
    backgroundColor: "#FFF5F0",
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  introText: {
    flex: 1,
  },
  title: {
    color: "#1F2937",
    fontSize: 17,
    fontWeight: "700",
  },
  subtitle: {
    color: "#6B7280",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    gap: 12,
    padding: 16,
  },
  label: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 6,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D1D5DB",
    borderRadius: 9,
    borderWidth: 1,
    color: "#111827",
    fontSize: 15,
    height: 48,
    paddingHorizontal: 12,
  },
  descriptionInput: {
    height: 110,
    paddingTop: 12,
  },
  timeHalfOptions: {
    gap: 8,
  },
  timeHalfOption: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D1D5DB",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 62,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  timeHalfOptionSelected: {
    backgroundColor: "#FFF7F2",
    borderColor: "#FF6B35",
  },
  timeHalfText: {
    flex: 1,
    gap: 2,
  },
  timeHalfTitle: {
    color: "#1F2937",
    fontSize: 14,
    fontWeight: "600",
  },
  timeHalfHours: {
    color: "#6B7280",
    fontSize: 12,
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 13,
  },
  submitButton: {
    alignItems: "center",
    backgroundColor: "#FF6B35",
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    height: 50,
    justifyContent: "center",
    marginTop: 8,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
