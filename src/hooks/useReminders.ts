import { useEffect, useRef } from "react";
import type { Habit } from "@/types";

export function useReminders(habits: Habit[]) {
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!("Notification" in window)) return;

    // Request permission on mount
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }

    const checkReminders = () => {
      if (Notification.permission !== "granted") return;

      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const todayKey = now.toISOString().slice(0, 10);

      habits.forEach((habit) => {
        if (!habit.scheduledTime) return;
        const key = `${habit._id}-${todayKey}`;
        if (notifiedRef.current.has(key)) return;

        if (habit.scheduledTime === currentTime) {
          notifiedRef.current.add(key);
          new Notification("🔥 Time for your habit!", {
            body: `"${habit.title}" — ${habit.targetMinutes} min session`,
            icon: "/favicon.ico",
            tag: key,
          });
        }
      });
    };

    const interval = setInterval(checkReminders, 30_000); // check every 30s
    checkReminders();

    return () => clearInterval(interval);
  }, [habits]);
}

export function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}
