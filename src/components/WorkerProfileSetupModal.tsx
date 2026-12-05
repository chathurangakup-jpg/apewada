import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface WorkerProfileSetupModalProps {
  visible: boolean;
  userName: string;
  onCancel: () => void;
  onEditProfile: () => void;
}

export default function WorkerProfileSetupModal({
  visible,
  userName,
  onCancel,
  onEditProfile,
}: WorkerProfileSetupModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>
            Welcome{userName ? ` ${userName}` : ""}
          </Text>
          <Text style={styles.message}>
            Please go to Profile → Edit Profile and fill in your relevant
            details. Our admin will approve your profile soon.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.cancelButton}
              onPress={onCancel}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.editButton}
              onPress={onEditProfile}
            >
              <Text style={styles.editButtonText}>Edit profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    padding: 24,
  },

  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    padding: 24,
  },

  title: {
    color: "#1F2937",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
  },

  message: {
    color: "#4B5563",
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },

  actions: {
    flexDirection: "row",
    gap: 12,
  },

  cancelButton: {
    alignItems: "center",
    borderColor: "#D1D5DB",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 13,
  },

  cancelButtonText: {
    color: "#4B5563",
    fontSize: 15,
    fontWeight: "700",
  },

  editButton: {
    alignItems: "center",
    backgroundColor: "#FF6B35",
    borderRadius: 8,
    flex: 1,
    paddingVertical: 13,
  },

  editButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
