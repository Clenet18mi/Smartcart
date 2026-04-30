import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, StyleSheet, View } from "react-native";

import { Toast, type ToastTone } from "@/components/Toast";

// ─────────────────────────────────────────────────────────────────────────────

type FeedbackContextValue = {
  showToast: (message: string, tone?: ToastTone) => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

// ─────────────────────────────────────────────────────────────────────────────

/**
 * FeedbackProvider
 *
 * FIX: added slide-up + fade-in/out animation via Animated.Value.
 *   – On mount:   translateY from +24 → 0, opacity 0 → 1  (150 ms)
 *   – On dismiss: translateY 0 → +24, opacity 1 → 0       (180 ms), then hidden
 *
 * FIX: host container no longer uses `tokens.*` for positioning; it only holds
 * the Animated wrapper so the toast itself (via <Toast />) handles all colours.
 */
export function FeedbackProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const [visible, setVisible] = useState(false);

  const translateY = useRef(new Animated.Value(24)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Trigger entrance animation */
  const animateIn = useCallback(() => {
    translateY.setValue(24);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [translateY, opacity]);

  /** Trigger exit animation, then hide */
  const animateOut = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 24,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setToast(null);
    });
  }, [translateY, opacity]);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      // Cancel any pending dismiss
      if (dismissTimer.current) clearTimeout(dismissTimer.current);

      setToast({ message, tone });
      setVisible(true);
      animateIn();

      // Auto-dismiss after 2.4 s
      dismissTimer.current = setTimeout(() => {
        animateOut();
      }, 2400);
    },
    [animateIn, animateOut],
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {visible && toast ? (
        <View pointerEvents="none" style={styles.host}>
          <Animated.View style={{ opacity, transform: [{ translateY }] }}>
            <Toast message={toast.message} tone={toast.tone} />
          </Animated.View>
        </View>
      ) : null}
    </FeedbackContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within FeedbackProvider");
  }
  return context;
}

// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Positioned above the bottom-tab bar (≈ 80 px) + a little breathing room.
  host: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 100,
    alignItems: "center",
  },
});