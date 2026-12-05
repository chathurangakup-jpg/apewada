// app/(public)/worker/[id].tsx
import { selectApiAuthUser } from "@/app/store/auth/authSelector";
import {
  selectWorkerById,
  selectWorkerDetailsError,
  selectWorkerDetailsLoading,
} from "@/app/store/home/homeSelector";
import type { WorkerBookedSlot } from "@/app/store/home/homeServices";
import { fetchWorkerById } from "@/app/store/home/homeThunk";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { selectCurrentUser } from "@/app/store/profile/profileSelector";
import Header from "@/components/Splash/commonComponents/Header";
import WorkerBookingRequests from "@/components/WorkerBookingRequests";
import WorkerRatingModal from "@/components/WorkerRatingModal";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { Card, Chip, Divider } from "react-native-paper";

function getLocalDateString(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatSlotTime(value: string | null) {
  return value ? value.slice(0, 5) : null;
}

function formatCalendarDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function getDateOnly(value?: string | null) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : getLocalDateString(date);
}

function getTimeSlotsForDate(slots: WorkerBookedSlot[], date: string) {
  return slots.filter((slot) => slot.date === date);
}

export default function WorkerDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ workerId: string | string[] }>();
  const workerId = Array.isArray(params.workerId)
    ? params.workerId[0]
    : params.workerId;
  const dispatch = useAppDispatch();
  const worker = useAppSelector((state) =>
    workerId ? selectWorkerById(state, workerId) : null,
  );
  const isLoading = useAppSelector((state) =>
    workerId ? selectWorkerDetailsLoading(state, workerId) : false,
  );
  const error = useAppSelector((state) =>
    workerId ? selectWorkerDetailsError(state, workerId) : null,
  );
  const apiAuthUser = useAppSelector(selectApiAuthUser);
  const profileUser = useAppSelector(selectCurrentUser);
  const isCustomerViewer =
    (profileUser ?? apiAuthUser)?.role.toUpperCase() === "CUSTOMER";
  const { t } = useTranslation();

  const [isExpanded, setIsExpanded] = useState(false);
  const [ratingsVisible, setRatingsVisible] = useState(false);
  const [selectedBookingDate, setSelectedBookingDate] = useState(() =>
    getLocalDateString(new Date()),
  );
  const pendingConfirmationDates = useMemo(
    () =>
      new Set(
        (worker?.bookingRequests ?? [])
          .filter(
            (request) =>
              request.status.toUpperCase() === "PENDING_CONFIRMATION",
          )
          .map((request) => getDateOnly(request.scheduledDate))
          .filter((date): date is string => date !== null),
      ),
    [worker?.bookingRequests],
  );
  const availableBookedSlots = useMemo(
    () =>
      (worker?.bookedSlots ?? []).filter(
        (slot) => !pendingConfirmationDates.has(slot.date),
      ),
    [pendingConfirmationDates, worker?.bookedSlots],
  );
  const markedBookingDates = useMemo(() => {
    const slots = availableBookedSlots;
    const marks: Record<
      string,
      {
        type: "custom";
        selected?: boolean;
        customStyles: {
          container: {
            backgroundColor: string;
            borderWidth?: number;
            borderColor?: string;
          };
          text: { color: string; fontWeight: "700" };
        };
      }
    > = {};
    slots.forEach((slot) => {
      const alreadyMarkedFullyBooked =
        marks[slot.date]?.customStyles.container.backgroundColor === "#EF4444";
      const isFullyBooked = slot.isFullyBooked || alreadyMarkedFullyBooked;
      marks[slot.date] = {
        type: "custom",
        selected: slot.date === selectedBookingDate,
        customStyles: {
          container: {
            backgroundColor: isFullyBooked ? "#EF4444" : "#FF6B35",
            ...(slot.date === selectedBookingDate
              ? { borderWidth: 2, borderColor: "#1F2937" }
              : {}),
          },
          text: { color: "#FFFFFF", fontWeight: "700" },
        },
      };
    });

    return {
      ...marks,
      ...(marks[selectedBookingDate]
        ? {}
        : {
            [selectedBookingDate]: {
              type: "custom" as const,
              selected: true,
              customStyles: {
                container: { backgroundColor: "#FF6B35" },
                text: { color: "#FFFFFF", fontWeight: "700" as const },
              },
            },
          }),
    };
  }, [availableBookedSlots, selectedBookingDate]);

  useEffect(() => {
    if (workerId && !worker && !isLoading && !error) {
      void dispatch(fetchWorkerById(workerId));
    }
  }, [dispatch, error, isLoading, worker, workerId]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={styles.loadingText}>{t("worker.loading")}</Text>
      </View>
    );
  }

  if (error || !worker) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
        <Text style={styles.errorText}>{error || t("worker.failed")}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            if (workerId) {
              void dispatch(fetchWorkerById(workerId));
            }
          }}
        >
          <Text style={styles.retryButtonText}>{t("worker.retry")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCall = () => {
    if (worker.user?.phone) {
      Linking.openURL(`tel:${worker.user.phone}`);
    }
  };

  const handleMessage = () => {
    const participantId = worker.user?.id ?? worker.id;
    router.push({
      pathname: "/(public)/(tabs)/chat",
      params: {
        participantId,
        participantName: worker.user?.name || worker.name,
        workerId: worker.id,
      },
    });
  };

  const handleHire = () => {
    router.push({
      pathname: "/(public)/(tabs)/home/booking-request",
      params: {
        workerId: worker.id,
        workerName: worker.user?.name || worker.name,
      },
    });
  };

  const workerServices = worker.services ?? [];
  const bookedSlots = availableBookedSlots;
  const selectedDateSlots = getTimeSlotsForDate(
    bookedSlots,
    selectedBookingDate,
  );
  const workerExperiences = worker.experiences ?? [];
  const workerEducation = worker.education ?? [];
  const workerPortfolio = worker.portfolio ?? [];
  const completedBookingCount =
    worker.bookingRequests?.filter(
      (request) => request.status.toUpperCase() === "COMPLETED",
    ).length ?? 0;
  const toggleDescription = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header with Back Button */}
      <Header title={t("worker.profileTitle")} />

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <Image
          source={{
            uri:
              worker.user?.avatar ||
              worker.avatarPath ||
              "https://i.pravatar.cc/200",
          }}
          style={styles.avatar}
        />

        <View style={styles.nameContainer}>
          <Text style={styles.name}>{worker.user?.name || worker.name}</Text>
          {worker.verified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#34C759" />
              <Text style={styles.verifiedText}>{t("worker.verified")}</Text>
            </View>
          )}
        </View>

        <Text style={styles.profession}>{worker.profession}</Text>

        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={16} color="#6B7280" />
          <Text style={styles.location}>
            {worker.location?.district}, {worker.location?.city}
          </Text>
        </View>

        {/* Rating and Stats */}
        <View style={styles.statsContainer}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Show worker ratings"
            style={styles.statItem}
            onPress={() => setRatingsVisible(true)}
          >
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={20} color="#FFB800" />
              <Text style={styles.ratingText}>
                {(worker.rating ?? Number(worker.averageRating || 0)).toFixed(
                  1,
                )}
              </Text>
            </View>
            <Text style={styles.statLabel}>{t("worker.rating")}</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{completedBookingCount}</Text>
            <Text style={styles.statLabel}>{t("worker.jobsDone")}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{worker.experience || 0}+</Text>
            <Text style={styles.statLabel}>{t("worker.yearsExp")}</Text>
          </View>

          {worker.hourlyRate && (
            <>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>Rs.{worker.hourlyRate}</Text>
                <Text style={styles.statLabel}>{t("worker.hourlyRate")}</Text>
              </View>
            </>
          )}
        </View>

        {isCustomerViewer && (
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.callButton} onPress={handleCall}>
              <Ionicons name="call-outline" size={20} color="#FFFFFF" />
              <Text style={styles.callButtonText}>{t("worker.call")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.messageButton}
              onPress={handleMessage}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#FF6B35" />
              <Text style={styles.messageButtonText}>
                {t("worker.message")}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.hireButton} onPress={handleHire}>
              <Text style={styles.hireButtonText}>{t("worker.hireNow")}</Text>
            </TouchableOpacity>
          </View>
        )}
        <WorkerRatingModal
          visible={ratingsVisible}
          rating={worker.rating ?? Number(worker.averageRating || 0)}
          reviewCount={worker.reviewCount ?? 0}
          reviews={worker.reviews ?? []}
          onClose={() => setRatingsVisible(false)}
        />
      </View>

      {bookedSlots.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="calendar-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>Booked dates</Text>
            </View>
            <Calendar
              markingType="custom"
              markedDates={markedBookingDates}
              onDayPress={(day) => setSelectedBookingDate(day.dateString)}
              theme={{
                calendarBackground: "#FFFFFF",
                selectedDayBackgroundColor: "#FF6B35",
                todayTextColor: "#FF6B35",
                arrowColor: "#FF6B35",
                monthTextColor: "#1F2937",
                textDayFontWeight: "500",
                textMonthFontWeight: "700",
              }}
            />
            <View style={styles.calendarLegend}>
              <View style={styles.calendarLegendItem}>
                <View
                  style={[
                    styles.calendarLegendSwatch,
                    styles.calendarAvailableDot,
                  ]}
                />
                <Text style={styles.serviceDescription}>Time slots booked</Text>
              </View>
              <View style={styles.calendarLegendItem}>
                <View
                  style={[styles.calendarLegendSwatch, styles.calendarFullDot]}
                />
                <Text style={styles.serviceDescription}>Fully booked</Text>
              </View>
            </View>
            <View style={styles.selectedDateSlots}>
              <Text style={styles.serviceName}>
                {formatCalendarDate(selectedBookingDate)}
              </Text>
              {selectedDateSlots.length === 0 ? (
                <Text style={styles.serviceDescription}>
                  No booked slots on this date.
                </Text>
              ) : (
                selectedDateSlots.map((slot) => (
                  <View key={slot.id} style={styles.bookedSlot}>
                    <Ionicons
                      name={
                        slot.isFullyBooked
                          ? "close-circle-outline"
                          : "time-outline"
                      }
                      size={18}
                      color={slot.isFullyBooked ? "#EF4444" : "#FF6B35"}
                    />
                    <Text style={styles.serviceDescription}>
                      {slot.isFullyBooked
                        ? "Fully booked"
                        : `${formatSlotTime(slot.startTime) ?? "—"} - ${
                            formatSlotTime(slot.endTime) ?? "—"
                          }`}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.infoCard}>
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Ionicons name="construct-outline" size={22} color="#FF6B35" />
            <Text style={styles.sectionTitle}>{t("worker.categories")}</Text>
          </View>
          <View style={styles.skillsContainer}>
            {worker.categories.map((category) => (
              <Chip key={category.id} style={styles.skillChip}>
                {category.nameEn}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* About Section */}
      {worker.description && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons
                name="information-circle-outline"
                size={22}
                color="#FF6B35"
              />
              <Text style={styles.sectionTitle}>{t("worker.about")}</Text>
            </View>
            <Text
              style={styles.description}
              numberOfLines={isExpanded ? undefined : 3}
            >
              {worker.description}
            </Text>
            {worker.description.length > 120 && (
              <TouchableOpacity onPress={toggleDescription}>
                <Text style={styles.readMore}>
                  {isExpanded ? t("worker.readLess") : t("worker.readMore")}
                </Text>
              </TouchableOpacity>
            )}
          </Card.Content>
        </Card>
      )}

      {worker.bookingRequests && (
        <View style={styles.infoCard}>
          <WorkerBookingRequests requests={worker.bookingRequests} />
        </View>
      )}

      {workerExperiences.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>
                {t("worker.workExperience")}
              </Text>
            </View>
            {workerExperiences.map((experience, index) => (
              <View key={experience.id}>
                <View style={styles.serviceItem}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>
                      {experience.jobTitle} · {experience.companyName}
                    </Text>
                    <Text style={styles.serviceDescription}>
                      {experience.startDate.slice(0, 10) || "—"} -{" "}
                      {experience.isCurrent
                        ? t("worker.present")
                        : (experience.endDate?.slice(0, 10) ?? "—")}
                    </Text>
                    {experience.description && (
                      <Text style={styles.serviceDescription}>
                        {experience.description}
                      </Text>
                    )}
                  </View>
                </View>
                {index < workerExperiences.length - 1 && (
                  <Divider style={styles.serviceDivider} />
                )}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {(worker.educationSummary || workerEducation.length > 0) && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="school-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>{t("worker.education")}</Text>
            </View>
            {worker.educationSummary && (
              <Text style={styles.description}>{worker.educationSummary}</Text>
            )}
            {workerEducation.map((education, index) => (
              <View key={education.id}>
                <View style={styles.serviceItem}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>
                      {education.qualification}
                    </Text>
                    <Text style={styles.serviceDescription}>
                      {education.institution}
                    </Text>
                    {education.description && (
                      <Text style={styles.serviceDescription}>
                        {education.description}
                      </Text>
                    )}
                  </View>
                </View>
                {index < workerEducation.length - 1 && (
                  <Divider style={styles.serviceDivider} />
                )}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {workerPortfolio.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="images-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>{t("worker.portfolio")}</Text>
            </View>
            {workerPortfolio.map((item, index) => (
              <View key={item.id}>
                <View style={styles.serviceItem}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{item.title}</Text>
                    {item.description && (
                      <Text style={styles.serviceDescription}>
                        {item.description}
                      </Text>
                    )}
                    {item.completedAt && (
                      <Text style={styles.serviceDuration}>
                        {item.completedAt.slice(0, 10)}
                      </Text>
                    )}
                  </View>
                </View>
                {index < workerPortfolio.length - 1 && (
                  <Divider style={styles.serviceDivider} />
                )}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Services Section */}
      {workerServices.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="construct-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>{t("worker.services")}</Text>
            </View>

            {workerServices.map((service, index) => (
              <View key={service.id}>
                <View style={styles.serviceItem}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{service.name}</Text>
                    {service.description && (
                      <Text style={styles.serviceDescription}>
                        {service.description}
                      </Text>
                    )}
                    {service.duration && (
                      <Text style={styles.serviceDuration}>
                        ⏱ {service.duration}
                      </Text>
                    )}
                  </View>
                  {service.price && (
                    <Text style={styles.servicePrice}>Rs. {service.price}</Text>
                  )}
                </View>
                {index < workerServices.length - 1 && (
                  <Divider style={styles.serviceDivider} />
                )}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Skills Section */}
      {worker.skills && worker.skills.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="bulb-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>{t("worker.skills")}</Text>
            </View>

            <View style={styles.skillsContainer}>
              {worker.skills.map((skill: string) => (
                <Chip key={skill} style={styles.skillChip}>
                  {skill}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Availability Section */}
      {worker.availability && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="time-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>
                {t("worker.availability")}
              </Text>
            </View>

            <View style={styles.availabilityStatus}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      worker.availability.status === "available"
                        ? "#34C759"
                        : worker.availability.status === "busy"
                          ? "#FF9500"
                          : "#FF3B30",
                  },
                ]}
              />
              <Text style={styles.availabilityText}>
                {t(`worker.${worker.availability.status}`) ||
                  worker.availability.status}
              </Text>
            </View>

            {worker.availability.schedule?.map(
              (schedule: string, index: number) => (
                <Text key={index} style={styles.scheduleText}>
                  • {schedule}
                </Text>
              ),
            )}
          </Card.Content>
        </Card>
      )}

      {/* Certifications Section */}
      {worker.certifications && worker.certifications.length > 0 && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Ionicons name="ribbon-outline" size={22} color="#FF6B35" />
              <Text style={styles.sectionTitle}>
                {t("worker.certifications")}
              </Text>
            </View>

            {worker.certifications.map((cert: string, index: number) => (
              <View key={index} style={styles.certItem}>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={styles.certText}>{cert}</Text>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Bottom Spacer */}
      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6B7280",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 12,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: "#FF6B35",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 20,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    padding: 4,
  },
  shareButton: {
    padding: 4,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 8,
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#FF6B35",
  },
  nameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 8,
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  verifiedText: {
    fontSize: 11,
    color: "#34C759",
    fontWeight: "500",
  },
  profession: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 2,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  location: {
    fontSize: 14,
    color: "#6B7280",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    width: "100%",
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1F2937",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1F2937",
  },
  statLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#E5E7EB",
  },
  actionButtons: {
    flexDirection: "row",
    width: "100%",
    marginTop: 16,
    gap: 8,
  },
  callButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#34C759",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  callButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  messageButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF5F0",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  messageButtonText: {
    color: "#FF6B35",
    fontWeight: "600",
    fontSize: 14,
  },
  hireButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FF6B35",
    paddingVertical: 10,
    borderRadius: 8,
  },
  hireButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  infoCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#1F2937",
  },
  calendarLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 12,
  },
  calendarLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  calendarLegendSwatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  calendarAvailableDot: {
    backgroundColor: "#FF6B35",
  },
  calendarFullDot: {
    backgroundColor: "#EF4444",
  },
  selectedDateSlots: {
    gap: 8,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  bookedSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  description: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  readMore: {
    fontSize: 14,
    color: "#FF6B35",
    fontWeight: "500",
    marginTop: 4,
  },
  serviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 8,
  },
  serviceInfo: {
    flex: 1,
    marginRight: 12,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1F2937",
  },
  serviceDescription: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },
  serviceDuration: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  servicePrice: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FF6B35",
  },
  serviceDivider: {
    marginVertical: 4,
  },
  skillsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  skillChip: {
    backgroundColor: "#FFF5F0",
    borderColor: "#FF6B35",
    borderWidth: 1,
  },
  availabilityStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  availabilityText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1F2937",
  },
  scheduleText: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 4,
    paddingLeft: 4,
  },
  certItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  certText: {
    fontSize: 14,
    color: "#4B5563",
  },
  languagesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  languageChip: {
    backgroundColor: "#F3F4F6",
  },
  bottomSpacer: {
    height: 30,
  },
});
