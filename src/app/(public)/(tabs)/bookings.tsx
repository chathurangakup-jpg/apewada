import { selectApiAuthUser } from "@/app/store/auth/authSelector";
import {
  selectCustomerBookings,
  selectBookingError,
  selectBookingNotification,
  selectBookingSubmitting,
  selectBookingsLoading,
  selectWorkerBookings,
} from "@/app/store/bookings/bookingSelector";
import type { WorkerCustomerDetails } from "@/app/store/bookings/bookingServices";
import { clearBookingNotification } from "@/app/store/bookings/bookingSlice";
import {
  cancelExistingBooking,
  changeBookingStatus,
  fetchBookings,
  fetchWorkerCustomerDetails,
  respondBooking,
  submitBookingReview,
} from "@/app/store/bookings/bookingThunk";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { selectCurrentUser } from "@/app/store/profile/profileSelector";
import Header from "@/components/Splash/commonComponents/Header";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function BookingsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const profileUser = useAppSelector(selectCurrentUser);
  const apiAuthUser = useAppSelector(selectApiAuthUser);
  const user = profileUser ?? apiAuthUser;
  const userRole = user?.role.toUpperCase();
  const role =
    userRole === "WORKER"
      ? "WORKER"
      : userRole === "CUSTOMER"
        ? "CUSTOMER"
        : null;
  const bookings = useAppSelector(
    role === "WORKER"
      ? selectWorkerBookings
      : selectCustomerBookings,
  );
  const visibleBookings = role ? bookings : [];
  const loading = useAppSelector(selectBookingsLoading);
  const submitting = useAppSelector(selectBookingSubmitting);
  const error = useAppSelector(selectBookingError);
  const notification = useAppSelector(selectBookingNotification);
  const [cancellationBookingId, setCancellationBookingId] = useState<
    string | null
  >(null);
  const [customerDetails, setCustomerDetails] =
    useState<WorkerCustomerDetails | null>(null);
  const [customerDetailsId, setCustomerDetailsId] = useState<string | null>(
    null,
  );
  const [customerDetailsLoading, setCustomerDetailsLoading] = useState(false);
  const [customerDetailsError, setCustomerDetailsError] = useState<
    string | null
  >(null);
  const customerDetailsRequestId = useRef(0);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [reviewSuccessVisible, setReviewSuccessVisible] = useState(false);

  useEffect(() => {
    if (!reviewSuccessVisible) return;
    const timeout = setTimeout(() => setReviewSuccessVisible(false), 2500);
    return () => clearTimeout(timeout);
  }, [reviewSuccessVisible]);

  useEffect(() => {
    if (role) {
      void dispatch(fetchBookings(role));
    }
  }, [dispatch, role]);

  const onRefresh = async () => {
    if (!role) return;

    setRefreshing(true);
    try {
      await dispatch(fetchBookings(role));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!notification) return;
    Alert.alert("Booking", notification, [
      { text: "OK", onPress: () => dispatch(clearBookingNotification()) },
    ]);
  }, [dispatch, notification]);

  const closeCancellationModal = () => {
    if (submitting) return;
    setCancellationBookingId(null);
    setCancellationReason("");
  };

  const closeReviewModal = () => {
    if (submitting) return;
    setReviewBookingId(null);
    setRating("5");
    setComment("");
  };

  const loadCustomerDetails = async (customerId: string) => {
    const requestId = ++customerDetailsRequestId.current;
    setCustomerDetailsId(customerId);
    setCustomerDetails(null);
    setCustomerDetailsError(null);
    setCustomerDetailsLoading(true);

    try {
      const details = await dispatch(
        fetchWorkerCustomerDetails(customerId),
      ).unwrap();
      if (requestId === customerDetailsRequestId.current) {
        setCustomerDetails(details);
      }
    } catch (detailsError) {
      if (requestId === customerDetailsRequestId.current) {
        setCustomerDetailsError(
          typeof detailsError === "string"
            ? detailsError
            : "Unable to load customer details.",
        );
      }
    } finally {
      if (requestId === customerDetailsRequestId.current) {
        setCustomerDetailsLoading(false);
      }
    }
  };

  const closeCustomerDetails = () => {
    customerDetailsRequestId.current += 1;
    setCustomerDetailsId(null);
    setCustomerDetails(null);
    setCustomerDetailsError(null);
    setCustomerDetailsLoading(false);
  };

  const startCustomerChat = () => {
    if (!customerDetails) return;

    const participantId =
      customerDetails.user?.id ??
      customerDetails.account?.id ??
      customerDetails.id;
    const participantName =
      customerDetails.user?.name ??
      customerDetails.account?.name ??
      customerDetails.name ??
      "Customer";

    closeCustomerDetails();
    router.push({
      pathname: "/(public)/(tabs)/chat",
      params: { participantId, participantName },
    });
  };

  const submitReview = async () => {
    if (!reviewBookingId) return;

    const value = Number(rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      Alert.alert("Review", "Rating must be a whole number from 1 to 5.");
      return;
    }

    try {
      await dispatch(
        submitBookingReview({
          bookingId: reviewBookingId,
          rating: value,
          comment: comment.trim() || undefined,
        }),
      ).unwrap();
      setReviewBookingId(null);
      setRating("5");
      setComment("");
      setReviewSuccessVisible(true);
    } catch (reviewError) {
      Alert.alert(
        "Unable to submit review",
        typeof reviewError === "string" ? reviewError : "Please try again.",
      );
    }
  };

  const confirmCancellation = async () => {
    const reason = cancellationReason.trim();
    if (!role || !cancellationBookingId || !reason) {
      Alert.alert("Booking", "Enter a reason before cancelling.");
      return;
    }

    try {
      await dispatch(
        cancelExistingBooking({
          role,
          bookingId: cancellationBookingId,
          reason,
        }),
      ).unwrap();
      setCancellationBookingId(null);
      setCancellationReason("");
    } catch (cancelError) {
      Alert.alert(
        "Unable to cancel booking",
        typeof cancelError === "string"
          ? cancelError
          : "Please try again.",
      );
    }
  };

  return (
    <View style={styles.screen}>
      <Header title="Bookings" showBackButton={false} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor="#FF6B35"
            colors={["#FF6B35"]}
          />
        }
        >
        {!role && (
        <Text style={styles.empty}>
          Booking requests are available for customer and worker accounts.
        </Text>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
      {loading && visibleBookings.length === 0 ? (
        <ActivityIndicator size="large" color="#FF6B35" />
      ) : visibleBookings.length === 0 ? (
        <Text style={styles.empty}>No booking requests yet.</Text>
      ) : (
        visibleBookings.map((booking) => {
          const customerId = booking.customerId ?? booking.customer?.id;
          const isPending = ["PENDING", "PENDING_CONFIRMATION"].includes(
            booking.status.toUpperCase(),
          );
          const isAccepted = ["ACCEPTED", "CONFIRMED", "SCHEDULED"].includes(
            booking.status.toUpperCase(),
          );
          return (
            <View key={booking.id} style={styles.card}>
              {role === "WORKER" ? (
                <View style={styles.bookingPerson}>
                  <Image
                    source={{
                      uri: `https://i.pravatar.cc/100?u=${encodeURIComponent(
                        customerId ?? booking.id,
                      )}`,
                    }}
                    style={styles.bookingAvatar}
                  />
                  <Text style={styles.cardTitle}>
                    {booking.customer?.name ||
                      booking.customerName ||
                      "Customer"}
                  </Text>
                </View>
              ) : (
                <Text style={styles.cardTitle}>
                  {booking.worker?.name || booking.workerName || "Worker"}
                </Text>
              )}
              {role === "WORKER" && customerId && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.customerDetailsButton}
                  onPress={() => void loadCustomerDetails(customerId)}
                >
                  <Ionicons
                    name="person-circle-outline"
                    size={18}
                    color="#FF6B35"
                  />
                  <Text style={styles.customerDetailsButtonText}>
                    View customer details
                  </Text>
                </TouchableOpacity>
              )}
              {role === "WORKER" && booking.customer?.phone && (
                <Text style={styles.detail}>
                  Phone: {booking.customer.phone}
                </Text>
              )}
              {role === "CUSTOMER" && booking.worker?.phone && (
                <Text style={styles.detail}>
                  Phone: {booking.worker.phone}
                </Text>
              )}
              {booking.jobTitle && (
                <Text style={styles.detail}>Job: {booking.jobTitle}</Text>
              )}
              {role === "WORKER" && booking.description?.trim() && (
                <Text style={styles.detail}>
                  Description: {booking.description}
                </Text>
              )}
              <Text style={styles.detail}>Status: {booking.status}</Text>
              {booking.budget != null && (
                <Text style={styles.detail}>
                  Booking budget: LKR {Number(booking.budget).toLocaleString()}
                </Text>
              )}
              {booking.jobBudget != null && (
                <Text style={styles.detail}>
                  Job budget: LKR {Number(booking.jobBudget).toLocaleString()}
                </Text>
              )}
              <Text style={styles.detail}>
                Date: {formatBookingDate(booking.scheduledDate)}
              </Text>
              <Text style={styles.detail}>
                Time: {formatBookingTime(booking.startTime)} -{" "}
                {formatBookingTime(booking.endTime)}
              </Text>
              {booking.confirmedAt && (
                <Text style={styles.detail}>
                  Confirmed: {formatBookingDate(booking.confirmedAt)}
                </Text>
              )}
              {["ACCEPTED", "CONFIRMED", "SCHEDULED", "IN_PROGRESS"].includes(
                booking.status.toUpperCase(),
              ) && (
                <TouchableOpacity
                  style={styles.rejectButton}
                  onPress={() => {
                    setCancellationReason("");
                    setCancellationBookingId(booking.id);
                  }}
                >
                  <Text style={styles.rejectText}>Cancel booking</Text>
                </TouchableOpacity>
              )}
              {role === "WORKER" && isPending && (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() =>
                      void dispatch(
                        respondBooking({
                          bookingId: booking.id,
                          decision: "ACCEPT",
                          scheduledDate: booking.scheduledDate?.slice(0, 10),
                          startTime: booking.startTime || "09:00",
                          endTime: booking.endTime || "11:00",
                        }),
                      )
                    }
                  >
                    <Text style={styles.primaryText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.rejectButton}
                    onPress={() =>
                      void dispatch(
                        respondBooking({
                          bookingId: booking.id,
                          decision: "REJECT",
                        }),
                      )
                    }
                  >
                    <Text style={styles.rejectText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
              {role === "WORKER" && isAccepted && (
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() =>
                    void dispatch(
                      changeBookingStatus({
                        bookingId: booking.id,
                        status: "IN_PROGRESS",
                      }),
                    )
                  }
                >
                  <Text style={styles.primaryText}>Mark in progress</Text>
                </TouchableOpacity>
              )}
              {role === "WORKER" &&
                booking.status.toUpperCase() === "IN_PROGRESS" && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() =>
                      void dispatch(
                        changeBookingStatus({
                          bookingId: booking.id,
                          status: "COMPLETED",
                        }),
                      )
                    }
                  >
                    <Text style={styles.primaryText}>Mark completed</Text>
                  </TouchableOpacity>
                )}
              {role === "CUSTOMER" &&
                booking.status.toUpperCase() === "COMPLETED" &&
                booking.reviewStatus !== true && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => {
                      setRating("5");
                      setComment("");
                      setReviewBookingId(booking.id);
                    }}
                  >
                    <Text style={styles.primaryText}>Review worker</Text>
                  </TouchableOpacity>
                )}
            </View>
          );
        })
      )}
      <Modal
        visible={customerDetailsId !== null}
        transparent
        animationType="slide"
        onRequestClose={closeCustomerDetails}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.customerModalCard}>
            <View style={styles.customerModalHeader}>
              <Text style={styles.cardTitle}>Customer details</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close customer details"
                onPress={closeCustomerDetails}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {customerDetailsLoading ? (
              <ActivityIndicator size="large" color="#FF6B35" />
            ) : customerDetailsError ? (
              <View style={styles.customerDetailsError}>
                <Text style={styles.error}>{customerDetailsError}</Text>
                {customerDetailsId && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() =>
                      void loadCustomerDetails(customerDetailsId)
                    }
                  >
                    <Text style={styles.primaryText}>Retry</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : customerDetails ? (
              <ScrollView
                style={styles.customerDetailsScroll}
                contentContainerStyle={styles.customerDetailsContent}
                showsVerticalScrollIndicator
              >
                <View style={styles.customerInfoSection}>
                  <Text style={styles.sectionTitle}>
                    {customerDetails.user?.name ||
                      customerDetails.account?.name ||
                      customerDetails.name ||
                      "Customer"}
                  </Text>
                  {(customerDetails.user?.phone ??
                    customerDetails.account?.phone ??
                    customerDetails.phone) && (
                    <Text style={styles.detail}>
                      Phone:{" "}
                      {customerDetails.user?.phone ??
                        customerDetails.account?.phone ??
                        customerDetails.phone}
                    </Text>
                  )}
                  {(customerDetails.user?.email ??
                    customerDetails.account?.email ??
                    customerDetails.email) && (
                    <Text style={styles.detail}>
                      Email:{" "}
                      {customerDetails.user?.email ??
                        customerDetails.account?.email ??
                        customerDetails.email}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.chatCustomerButton}
                  onPress={startCustomerChat}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.primaryText}>Chat with customer</Text>
                </TouchableOpacity>
                <View style={styles.customerInfoSection}>
                  <Text style={styles.sectionTitle}>Address</Text>
                  <Text style={styles.detail}>
                    {[
                      customerDetails.profile?.address ??
                        customerDetails.customerProfile?.address ??
                        customerDetails.address,
                      customerDetails.profile?.venue ??
                        customerDetails.customerProfile?.venue ??
                        customerDetails.venue,
                      customerDetails.profile?.city ??
                        customerDetails.customerProfile?.city ??
                        customerDetails.city,
                      customerDetails.profile?.district ??
                        customerDetails.customerProfile?.district ??
                        customerDetails.district,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Address not provided"}
                  </Text>
                </View>
                <View style={styles.customerInfoSection}>
                  <Text style={styles.sectionTitle}>Booking history</Text>
                  {customerDetails.bookingRequests?.length ? (
                    customerDetails.bookingRequests.map((booking) => (
                      <View key={booking.id} style={styles.customerBooking}>
                        <Text style={styles.cardTitle}>
                          {booking.jobTitle || "General booking"}
                        </Text>
                        <Text style={styles.detail}>
                          Status: {booking.status}
                        </Text>
                        {booking.budget != null && (
                          <Text style={styles.detail}>
                            Booking budget: LKR{" "}
                            {Number(booking.budget).toLocaleString()}
                          </Text>
                        )}
                        {booking.jobBudget != null && (
                          <Text style={styles.detail}>
                            Job budget: LKR{" "}
                            {Number(booking.jobBudget).toLocaleString()}
                          </Text>
                        )}
                        <Text style={styles.detail}>
                          Date: {formatBookingDate(booking.scheduledDate)}
                        </Text>
                        <Text style={styles.detail}>
                          Time: {formatBookingTime(booking.startTime)} -{" "}
                          {formatBookingTime(booking.endTime)}
                        </Text>
                        {booking.description?.trim() && (
                          <Text style={styles.detail}>
                            Description: {booking.description}
                          </Text>
                        )}
                      </View>
                    ))
                  ) : (
                    <Text style={styles.detail}>
                      No booking history available.
                    </Text>
                  )}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
      <Modal
        visible={reviewBookingId !== null}
        transparent
        animationType="fade"
        onRequestClose={closeReviewModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Review worker</Text>
            <Text style={styles.detail}>Tap a star to rate the worker.</Text>
            <View style={styles.ratingPicker}>
              {[1, 2, 3, 4, 5].map((value) => {
                const selected = value <= Number(rating);
                return (
                  <TouchableOpacity
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={`${value} star${value === 1 ? "" : "s"}`}
                    accessibilityState={{ selected, disabled: submitting }}
                    disabled={submitting}
                    style={styles.ratingStar}
                    onPress={() => setRating(String(value))}
                  >
                    <Ionicons
                      name={selected ? "star" : "star-outline"}
                      size={36}
                      color={selected ? "#F59E0B" : "#9CA3AF"}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.ratingLabel}>{rating} out of 5</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Comment (optional)"
              multiline
              editable={!submitting}
              style={[styles.input, styles.comment]}
              textAlignVertical="top"
            />
            <View style={styles.actions}>
              <TouchableOpacity
                disabled={submitting}
                style={styles.rejectButton}
                onPress={closeReviewModal}
              >
                <Text style={styles.rejectText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={submitting}
                style={[
                  styles.primaryButton,
                  submitting && styles.disabledButton,
                ]}
                onPress={() => void submitReview()}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>Submit review</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={cancellationBookingId !== null}
        transparent
        animationType="fade"
        onRequestClose={closeCancellationModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Cancel booking</Text>
            <Text style={styles.detail}>
              Please tell us why you need to cancel this booking.
            </Text>
            <TextInput
              value={cancellationReason}
              onChangeText={setCancellationReason}
              placeholder="Enter cancellation reason"
              multiline
              editable={!submitting}
              style={[styles.input, styles.comment]}
              textAlignVertical="top"
            />
            <View style={styles.actions}>
              <TouchableOpacity
                disabled={submitting}
                style={styles.rejectButton}
                onPress={closeCancellationModal}
              >
                <Text style={styles.rejectText}>Keep booking</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={submitting || !cancellationReason.trim()}
                style={[
                  styles.primaryButton,
                  (submitting || !cancellationReason.trim()) &&
                    styles.disabledButton,
                ]}
                onPress={() => void confirmCancellation()}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>Confirm cancellation</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </ScrollView>
      {reviewSuccessVisible && (
        <View accessibilityRole="alert" style={styles.successToast}>
          <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
          <Text style={styles.successToastText}>
            Review submitted successfully
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFC" },
  successToast: {
    position: "absolute",
    top: 72,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: "#15803D",
    elevation: 5,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  successToastText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  container: { padding: 16, gap: 12, backgroundColor: "#F8FAFC", flexGrow: 1 },
  title: { fontSize: 26, fontWeight: "700", color: "#111827" },
  card: {
    padding: 16,
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardTitle: { fontSize: 17, fontWeight: "700", color: "#111827" },
  bookingPerson: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  bookingAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFF5F0",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#1F2937" },
  detail: { color: "#4B5563" },
  ratingPicker: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
  },
  ratingStar: { padding: 2 },
  ratingLabel: {
    color: "#4B5563",
    fontWeight: "600",
    textAlign: "center",
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
  },
  comment: { height: 92, paddingTop: 12, textAlignVertical: "top" },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(17, 24, 39, 0.55)",
  },
  modalCard: {
    padding: 20,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
  },
  customerModalCard: {
    maxHeight: "85%",
    padding: 20,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
  },
  customerModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeButton: {
    padding: 4,
  },
  customerDetailsScroll: {
    flexGrow: 0,
  },
  customerDetailsContent: {
    gap: 16,
    paddingBottom: 4,
  },
  customerInfoSection: {
    gap: 6,
  },
  customerBooking: {
    gap: 5,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  customerDetailsButton: {
    alignSelf: "flex-start",
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    paddingVertical: 4,
  },
  customerDetailsButtonText: {
    color: "#FF6B35",
    fontSize: 14,
    fontWeight: "600",
  },
  chatCustomerButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#FF6B35",
  },
  customerDetailsError: {
    alignItems: "center",
    gap: 12,
  },
  primaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#FF6B35",
  },
  primaryText: { color: "#FFFFFF", fontWeight: "700" },
  disabledButton: { opacity: 0.55 },
  rejectButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  rejectText: { color: "#DC2626", fontWeight: "700" },
  actions: { flexDirection: "row", gap: 8 },
  empty: { textAlign: "center", color: "#6B7280", marginTop: 32 },
  error: { color: "#B91C1C", textAlign: "center" },
});

function formatBookingDate(value?: string) {
  if (!value) return "Not set";

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);

  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatBookingTime(value?: string | null) {
  return value ? value.slice(0, 5) : "—";
}
