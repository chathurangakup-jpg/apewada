import {
  selectJobById,
  selectJobDetailsError,
  selectJobDetailsLoading,
} from "@/app/store/home/homeSelector";
import { fetchJobById } from "@/app/store/home/homeThunk";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  selectApiAuthRole,
  selectApiAuthUser,
} from "@/app/store/auth/authSelector";
import {
  selectCustomerDeletingJobId,
  selectCustomerJobById,
} from "@/app/store/customer/customerSelector";
import { deleteCustomerJob } from "@/app/store/customer/customerThunk";
import {
  selectIsSubmittingWorkerQuotation,
  selectSubmittedQuotationJobIds,
  selectWorkerQuotationError,
} from "@/app/store/workers/workerSelectors";
import { clearWorkerQuotationError } from "@/app/store/workers/workerSlice";
import { submitWorkerQuotation } from "@/app/store/workers/workerThunk";
import { selectCurrentUser } from "@/app/store/profile/profileSelector";
import Header from "@/components/Splash/commonComponents/Header";
import ProfileDatePicker from "@/components/ProfileDatePicker";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ============================================================
// SCREEN
// ============================================================

const getTodayDateString = () => {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

export default function JobDetailsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{
    jobId: string | string[];
  }>();
  const jobId = Array.isArray(params.jobId) ? params.jobId[0] : params.jobId;
  const job = useAppSelector((state) =>
    jobId ? selectJobById(state, jobId) : null,
  );
  const isLoading = useAppSelector((state) =>
    jobId ? selectJobDetailsLoading(state, jobId) : false,
  );
  const error = useAppSelector((state) =>
    jobId ? selectJobDetailsError(state, jobId) : null,
  );
  const customerJob = useAppSelector((state) =>
    selectCustomerJobById(state, jobId),
  );
  const deletingJobId = useAppSelector(selectCustomerDeletingJobId);
  const isSubmittingQuotation = useAppSelector(
    selectIsSubmittingWorkerQuotation,
  );
  const quotationError = useAppSelector(selectWorkerQuotationError);
  const submittedQuotationJobIds = useAppSelector(
    selectSubmittedQuotationJobIds,
  );
  const apiAuthUser = useAppSelector(selectApiAuthUser);
  const apiAuthRole = useAppSelector(selectApiAuthRole);
  const profileUser = useAppSelector(selectCurrentUser);
  const currentUser = profileUser ?? apiAuthUser;
  const isGuest = apiAuthRole === "GUEST" || !currentUser;
  const isWorkerViewer =
    currentUser?.role.toUpperCase() === "WORKER";
  const isCustomerViewer =
    currentUser?.role.toUpperCase() === "CUSTOMER";
  const [isCustomerModalVisible, setIsCustomerModalVisible] = useState(false);
  const [isQuotationModalVisible, setIsQuotationModalVisible] = useState(false);
  const [proposedBudget, setProposedBudget] = useState("");
  const [quotationMessage, setQuotationMessage] = useState("");
  const [proposedDate, setProposedDate] = useState(getTodayDateString);
  const [quotationFormError, setQuotationFormError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (jobId && !job && !isLoading && !error) {
      void dispatch(fetchJobById(jobId));
    }
  }, [dispatch, error, isLoading, job, jobId]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />

        <Text style={styles.loadingText}>Loading job details...</Text>
      </View>
    );
  }

  if (error || !job) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />

        <Text style={styles.errorTitle}>
          {error || t("jobs.jobDetailsNotFound")}
        </Text>

        <Text style={styles.errorText}>
          We couldn&apos;t load this job. It may have been removed or is no
          longer available.
        </Text>

        <View style={styles.errorActions}>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              if (jobId) {
                void dispatch(fetchJobById(jobId));
              }
            }}
          >
            <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />

            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const formatDate = (value?: string | null) => {
    if (!value) {
      return "N/A";
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "N/A"
      : date.toLocaleDateString(i18n.language, {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
  };

  const formattedDate = formatDate(job.createdAt);
  const preferredDate = formatDate(job.preferredDate);
  const formattedBudget =
    job.budget == null
      ? "Not set"
      : `LKR ${Number(job.budget).toLocaleString()}`;
  const categoryName = i18n.resolvedLanguage?.startsWith("si")
    ? job.categoryNameSi || job.categoryNameEn
    : job.categoryNameEn;
  const jobImages = job.images?.length
    ? job.images
    : job.image
      ? [job.image]
      : [];

  const isOpen = job.status?.toLowerCase() === "open";
  const customerId = job.customer?.id || job.customerId || job.clientId;
  const isCustomerOwner =
    isCustomerViewer &&
    (customerJob !== null || (!!currentUser?.id && customerId === currentUser.id));
  const canManageJob =
    isCustomerOwner &&
    (job.status || customerJob?.status)?.toUpperCase() === "PENDING_APPROVAL";
  const isDeleting = deletingJobId === job.id;

  const handleDeleteJob = () => {
    Alert.alert(
      "Delete job?",
      `Are you sure you want to delete "${job.title || job.name || "this job"}"? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void dispatch(deleteCustomerJob(job.id))
              .unwrap()
              .then(() => router.back())
              .catch((deleteError: unknown) => {
                Alert.alert(
                  "Unable to delete job",
                  deleteError instanceof Error
                    ? deleteError.message
                    : "Please try again.",
                );
              });
          },
        },
      ],
    );
  };

  const openQuotationForm = () => {
    setProposedBudget(job.budget != null ? String(job.budget) : "");
    setQuotationMessage("");
    setProposedDate(
      job.preferredDate
        ? job.preferredDate.slice(0, 10)
        : getTodayDateString(),
    );
    setQuotationFormError(null);
    dispatch(clearWorkerQuotationError());
    setIsQuotationModalVisible(true);
  };

  const handleSubmitQuotation = async () => {
    const budget = Number(proposedBudget);
    if (!Number.isFinite(budget) || budget <= 0) {
      setQuotationFormError("Enter a budget greater than zero.");
      return;
    }
    if (!quotationMessage.trim()) {
      setQuotationFormError("Add a message explaining your quotation.");
      return;
    }
    if (!proposedDate) {
      setQuotationFormError("Select your proposed date.");
      return;
    }
    if (!jobId) {
      setQuotationFormError("Unable to identify this job. Please try again.");
      return;
    }

    setQuotationFormError(null);
    const result = await dispatch(
      submitWorkerQuotation({
        jobId,
        quotation: {
          proposedBudget: budget,
          message: quotationMessage.trim(),
          proposedDate,
        },
      }),
    );
    if (submitWorkerQuotation.fulfilled.match(result)) {
      setIsQuotationModalVisible(false);
      Alert.alert(
        "Quotation submitted",
        "The customer has been notified of your quotation.",
      );
    }
  };

  const handleShowCustomerDetails = () => {
    if (isGuest) {
      router.push("/(auth)/login");
      return;
    }

    setIsCustomerModalVisible(true);
  };

  const handleMessageCustomer = () => {
    if (!customerId) {
      return;
    }

    router.push({
      pathname: "/(public)/(tabs)/chat",
      params: {
        participantId: customerId,
        participantName: job.customer?.name || "Customer",
        jobId: job.id,
      },
    });
  };

  // ============================================================
  // UI
  // ============================================================

  return (
    <View style={styles.container}>
      {/* ====================================================== */}
      {/* HEADER */}
      {/* ====================================================== */}

      <Header title="Job Details" />

      {/* ====================================================== */}
      {/* CONTENT */}
      {/* ====================================================== */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ==================================================== */}
        {/* JOB IMAGE */}
        {/* ==================================================== */}

        <View style={styles.imageContainer}>
          {jobImages.length > 0 ? (
            <Image
              source={{ uri: jobImages[0] }}
              style={styles.jobImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="briefcase-outline" size={60} color="#D1D5DB" />
            </View>
          )}

          {/* STATUS */}

          <View style={styles.statusBadge}>
            <View
              style={[styles.statusDot, !isOpen && styles.statusDotClosed]}
            />

            <Text
              style={[styles.statusText, !isOpen && styles.statusTextClosed]}
            >
              {job.status || "—"}
            </Text>
          </View>
        </View>

        {jobImages.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.imageGallery}
          >
            {jobImages.slice(1).map((image, index) => (
              <Image
                key={`${image}-${index}`}
                source={{ uri: image }}
                style={styles.galleryImage}
              />
            ))}
          </ScrollView>
        )}

        {/* ==================================================== */}
        {/* MAIN CONTENT */}
        {/* ==================================================== */}

        <View style={styles.contentContainer}>
          {/* ================================================== */}
          {/* CATEGORY */}
          {/* ================================================== */}

          <View style={styles.categoryBadge}>
            <Ionicons name="briefcase-outline" size={14} color="#FF6B35" />

            <Text style={styles.categoryText}>
              {categoryName ||
                (typeof job.category === "string"
                  ? job.category
                  : job.category?.nameEn) ||
                "General"}
            </Text>
          </View>

          {/* ================================================== */}
          {/* TITLE */}
          {/* ================================================== */}

          <Text style={styles.title}>{job.title}</Text>

          {/* ================================================== */}
          {/* LOCATION */}
          {/* ================================================== */}

          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={21} color="#FF6B35" />

            <View style={styles.locationContent}>
              <Text style={styles.locationCity}>
                {job.location?.city || job.city || "—"}
              </Text>

              <Text style={styles.locationDistrict}>
                {job.location?.district || job.district || "—"}
              </Text>
            </View>
          </View>

          {/* ================================================== */}
          {/* DESCRIPTION */}
          {/* ================================================== */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Description</Text>

            <Text style={styles.description}>{job.description}</Text>
          </View>

          {/* ================================================== */}
          {/* LOCATION DETAILS */}
          {/* ================================================== */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Location</Text>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="location-outline" size={20} color="#FF6B35" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>District</Text>

                  <Text style={styles.infoValue}>
                    {job.location?.district || job.district || "—"}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="navigate-outline" size={20} color="#FF6B35" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>City</Text>

                  <Text style={styles.infoValue}>
                    {job.location?.city || job.city || "—"}
                  </Text>
                </View>

                {job.venue && (
                  <>
                    <View style={styles.divider} />
                    <View style={styles.infoRow}>
                      <View style={styles.infoIcon}>
                        <Ionicons
                          name="navigate-circle-outline"
                          size={20}
                          color="#FF6B35"
                        />
                      </View>
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>Venue</Text>
                        <Text style={styles.infoValue}>{job.venue}</Text>
                      </View>
                    </View>
                  </>
                )}
              </View>
            </View>
          </View>

          {/* ================================================== */}
          {/* JOB INFORMATION */}
          {/* ================================================== */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Information</Text>

            <View style={styles.infoCard}>
              {/* Posted Date */}

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Posted On</Text>

                  <Text style={styles.infoValue}>{formattedDate}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="time-outline" size={20} color="#FF6B35" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Last Updated</Text>
                  <Text style={styles.infoValue}>
                    {formatDate(job.updatedAt)}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="pricetag-outline" size={20} color="#FF6B35" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Category</Text>

                  <Text style={styles.infoValue}>
                    {categoryName ||
                      (typeof job.category === "string"
                        ? job.category
                        : job.category?.nameEn) ||
                      "General"}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons
                    name="calendar-clear-outline"
                    size={20}
                    color="#FF6B35"
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Preferred Date</Text>
                  <Text style={styles.infoValue}>{preferredDate}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons
                    name="wallet-outline"
                    size={20}
                    color="#FF6B35"
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Budget</Text>
                  <Text style={styles.infoValue}>{formattedBudget}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Status */}

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color={isOpen ? "#22C55E" : "#9CA3AF"}
                  />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Status</Text>

                  <Text style={[styles.infoValue, isOpen && styles.openStatus]}>
                    {job.status || "—"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {job.rejectionReason && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Review Note</Text>
              <View style={styles.infoCard}>
                <Text style={styles.description}>{job.rejectionReason}</Text>
              </View>
            </View>
          )}

          {(job.approvedAt || job.approvedBy) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Approval</Text>
              <View style={styles.infoCard}>
                {job.approvedAt && (
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color="#22C55E"
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Approved On</Text>
                      <Text style={styles.infoValue}>
                        {formatDate(job.approvedAt)}
                      </Text>
                    </View>
                  </View>
                )}
                {job.approvedBy && (
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Ionicons
                        name="person-circle-outline"
                        size={20}
                        color="#FF6B35"
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Approved By</Text>
                      <Text style={styles.infoValue}>{job.approvedBy}</Text>
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ================================================== */}
          {/* CLIENT */}
          {/* ================================================== */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Posted By</Text>

            <TouchableOpacity
              style={styles.clientCard}
              activeOpacity={0.8}
              onPress={handleShowCustomerDetails}
            >
              <View style={styles.clientAvatar}>
                {job.customer?.avatarPath ? (
                  <Image
                    source={{ uri: job.customer.avatarPath }}
                    style={styles.customerAvatarImage}
                  />
                ) : (
                  <Ionicons name="person" size={26} color="#FF6B35" />
                )}
              </View>

              <View style={styles.clientInfo}>
                <Text style={styles.clientName}>
                  {job.customer?.name || "Customer"}
                </Text>

                <Text style={styles.clientId}>
                  Customer ID:{" "}
                  {job.customer?.id || job.customerId || job.clientId || "—"}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Modal
        transparent
        animationType="slide"
        visible={isCustomerModalVisible}
        onRequestClose={() => setIsCustomerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Customer Details</Text>
              <TouchableOpacity
                accessibilityLabel="Close customer details"
                onPress={() => setIsCustomerModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <View style={styles.customerDetails}>
              <Text style={styles.customerDetailName}>
                {job.customer?.name || "Customer"}
              </Text>
              <Text style={styles.customerDetailLabel}>Customer ID</Text>
              <Text style={styles.customerDetailValue}>{customerId || "—"}</Text>
              <View style={styles.modalDivider} />
              <Text style={styles.customerDetailLabel}>Email</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.email || "Not provided"}
              </Text>
              <Text style={styles.customerDetailLabel}>Phone</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.phone || "Not provided"}
              </Text>
              <Text style={styles.customerDetailLabel}>Address</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.address || "Not provided"}
              </Text>
              <Text style={styles.customerDetailLabel}>District</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.district || "Not provided"}
              </Text>
              <Text style={styles.customerDetailLabel}>City</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.city || "Not provided"}
              </Text>
              <Text style={styles.customerDetailLabel}>Venue</Text>
              <Text style={styles.customerDetailValue}>
                {job.customer?.venue || "Not provided"}
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        animationType="slide"
        visible={isQuotationModalVisible}
        onRequestClose={() => setIsQuotationModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.quotationModalContent}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Submit a Quotation</Text>
                <TouchableOpacity
                  accessibilityLabel="Close quotation form"
                  disabled={isSubmittingQuotation}
                  onPress={() => setIsQuotationModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#374151" />
                </TouchableOpacity>
              </View>

              <Text style={styles.quotationDescription}>
                Send the customer your proposed budget, message, and available
                date.
              </Text>

              <Text style={styles.quotationLabel}>Proposed budget (LKR)</Text>
              <TextInput
                accessibilityLabel="Proposed budget"
                style={styles.quotationInput}
                value={proposedBudget}
                onChangeText={setProposedBudget}
                keyboardType="decimal-pad"
                placeholder="e.g. 15000"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.quotationLabel}>Message</Text>
              <TextInput
                accessibilityLabel="Quotation message"
                style={[styles.quotationInput, styles.quotationMessageInput]}
                value={quotationMessage}
                onChangeText={setQuotationMessage}
                multiline
                maxLength={1000}
                textAlignVertical="top"
                placeholder="Describe how you can complete this job"
                placeholderTextColor="#9CA3AF"
              />

              <ProfileDatePicker
                label="Proposed date"
                value={proposedDate}
                onChange={setProposedDate}
                minimumDate={getStartOfToday()}
              />

              {(quotationFormError || quotationError) && (
                <Text style={styles.quotationError}>
                  {quotationFormError || quotationError}
                </Text>
              )}

              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.submitQuotationButton,
                  isSubmittingQuotation && styles.disabledActionButton,
                ]}
                disabled={isSubmittingQuotation}
                activeOpacity={0.8}
                onPress={() => void handleSubmitQuotation()}
              >
                {isSubmittingQuotation ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                )}
                <Text style={styles.submitQuotationButtonText}>
                  {isSubmittingQuotation ? "Submitting..." : "Send Quotation"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ====================================================== */}
      {/* BOTTOM ACTION */}
      {/* ====================================================== */}

      {canManageJob && (
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={deletingJobId !== null}
            style={styles.editJobButton}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: "/(public)/(tabs)/home/create-job",
                params: { jobId: job.id },
              })
            }
          >
            <Ionicons name="create-outline" size={20} color="#FF6B35" />
            <Text style={styles.editJobButtonText}>Edit Job</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={deletingJobId !== null}
            style={[
              styles.deleteJobButton,
              deletingJobId !== null && styles.disabledActionButton,
            ]}
            activeOpacity={0.8}
            onPress={handleDeleteJob}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.deleteJobButtonText}>
              {isDeleting ? "Deleting..." : "Delete Job"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {isOpen && isWorkerViewer && (
        <View style={styles.bottomContainer}>
          {customerId && (
            <TouchableOpacity
              style={styles.messageCustomerButton}
              activeOpacity={0.8}
              onPress={handleMessageCustomer}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#FF6B35" />
              <Text style={styles.messageCustomerButtonText}>
                {t("jobs.messageCustomer")}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.applyButton,
              submittedQuotationJobIds.includes(job.id) &&
                styles.disabledActionButton,
            ]}
            disabled={
              isSubmittingQuotation ||
              submittedQuotationJobIds.includes(job.id)
            }
            activeOpacity={0.8}
            onPress={openQuotationForm}
          >
            {isSubmittingQuotation ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send-outline" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.applyButtonText}>
              {submittedQuotationJobIds.includes(job.id)
                ? "Quotation Submitted"
                : "Apply for This Job"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  scrollContent: {
    paddingBottom: 120,
  },

  // ==========================================================
  // CENTER
  // ==========================================================

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 30,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6B7280",
  },

  errorTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: "700",
    color: "#1F2937",
  },

  errorText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7280",
    textAlign: "center",
  },

  errorActions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    gap: 10,
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#FF6B35",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: "#FFF5F0",
  },

  backButtonText: {
    color: "#FF6B35",
    fontSize: 14,
    fontWeight: "600",
  },

  // ==========================================================
  // IMAGE
  // ==========================================================

  imageContainer: {
    height: 240,
    backgroundColor: "#E5E7EB",
    position: "relative",
  },

  imageGallery: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  galleryImage: {
    width: 112,
    height: 88,
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
  },

  jobImage: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================================
  // STATUS
  // ==========================================================

  statusBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22C55E",
    marginRight: 6,
  },

  statusDotClosed: {
    backgroundColor: "#9CA3AF",
  },

  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#16A34A",
    textTransform: "capitalize",
  },

  statusTextClosed: {
    color: "#6B7280",
  },

  // ==========================================================
  // CONTENT
  // ==========================================================

  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },

  categoryBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5F0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
  },

  categoryText: {
    fontSize: 12,
    color: "#FF6B35",
    fontWeight: "600",
  },

  title: {
    marginTop: 12,
    fontSize: 26,
    lineHeight: 33,
    fontWeight: "700",
    color: "#111827",
  },

  // ==========================================================
  // LOCATION
  // ==========================================================

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 9,
  },

  locationContent: {
    flex: 1,
  },

  locationCity: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },

  locationDistrict: {
    marginTop: 2,
    fontSize: 13,
    color: "#6B7280",
  },

  // ==========================================================
  // BUDGET
  // ==========================================================

  budgetCard: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  budgetIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF5F0",
    marginRight: 12,
  },

  budgetContent: {
    flex: 1,
  },

  budgetLabel: {
    fontSize: 12,
    color: "#6B7280",
  },

  budgetValue: {
    marginTop: 3,
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },

  // ==========================================================
  // SECTION
  // ==========================================================

  section: {
    marginTop: 24,
  },

  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },

  description: {
    fontSize: 15,
    lineHeight: 24,
    color: "#4B5563",
  },

  // ==========================================================
  // INFO CARD
  // ==========================================================

  infoCard: {
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF5F0",
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 12,
    color: "#9CA3AF",
  },

  infoValue: {
    marginTop: 3,
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
    textTransform: "capitalize",
  },

  openStatus: {
    color: "#16A34A",
  },

  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
  },

  // ==========================================================
  // CLIENT
  // ==========================================================

  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF5F0",
  },

  customerAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 24,
  },

  clientInfo: {
    flex: 1,
    marginLeft: 12,
  },

  clientName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
  },

  clientId: {
    marginTop: 3,
    fontSize: 12,
    color: "#9CA3AF",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(17, 24, 39, 0.45)",
  },

  modalContent: {
    minHeight: "65%",
    maxHeight: "85%",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },

  quotationModalContent: {
    maxHeight: "90%",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },

  quotationDescription: {
    color: "#6B7280",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },

  quotationLabel: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 16,
  },

  quotationInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D1D5DB",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111827",
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  quotationMessageInput: {
    minHeight: 100,
  },

  quotationError: {
    color: "#B91C1C",
    fontSize: 13,
    marginTop: 12,
  },

  submitQuotationButton: {
    alignItems: "center",
    backgroundColor: "#FF6B35",
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    height: 50,
    justifyContent: "center",
    marginBottom: 12,
    marginTop: 20,
  },

  submitQuotationButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  customerDetails: {
    paddingTop: 20,
  },

  customerDetailName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },

  customerDetailLabel: {
    marginTop: 14,
    fontSize: 12,
    color: "#6B7280",
  },

  customerDetailValue: {
    marginTop: 4,
    fontSize: 15,
    color: "#374151",
  },

  modalDivider: {
    height: 1,
    marginTop: 18,
    backgroundColor: "#E5E7EB",
  },

  // ==========================================================
  // BOTTOM ACTION
  // ==========================================================

  bottomContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },

  applyButton: {
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FF6B35",
    borderRadius: 10,
  },

  editJobButton: {
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#FF6B35",
    borderRadius: 10,
    backgroundColor: "#FFF5F0",
  },

  editJobButtonText: {
    color: "#FF6B35",
    fontSize: 15,
    fontWeight: "700",
  },

  deleteJobButton: {
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    backgroundColor: "#DC2626",
  },

  deleteJobButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  disabledActionButton: {
    opacity: 0.6,
  },

  messageCustomerButton: {
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#FF6B35",
    borderRadius: 10,
    backgroundColor: "#FFF5F0",
  },

  messageCustomerButtonText: {
    color: "#FF6B35",
    fontSize: 14,
    fontWeight: "700",
  },

  applyButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  // ==========================================================
  // FETCHING
  // ==========================================================

  fetchingIndicator: {
    position: "absolute",
    top: 100,
    right: 16,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    elevation: 3,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
});
