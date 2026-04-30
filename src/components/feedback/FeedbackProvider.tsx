import { createContext, PropsWithChildren, useCallback, useContext, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Toast } from "@/components/Toast";
import { tokens } from "@/theme/tokens";

type Tone = "info" | "success" | "warning" | "error";

type FeedbackContextValue = {
  showToast: (message: string, tone?: Tone) => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);

  const showToast = useCallback((message: string, tone: Tone = "info") => {
    setToast({ message, tone });
    globalThis.setTimeout(() => setToast(null), 2200);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={styles.host}>
          <Toast message={toast.message} tone={toast.tone} />
        </View>
      ) : null}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within FeedbackProvider");
  }
  return context;
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 16, right: 16, bottom: 96 },
});
