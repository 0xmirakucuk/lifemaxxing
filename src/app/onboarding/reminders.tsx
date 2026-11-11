import { router } from 'expo-router';
import { useState } from 'react';
import { OnboardingFrame, OptionGroup, OptionRow } from '../../components/OnboardingFrame';
import { updateNotificationPrefs } from '../../db/repos/profile';
import { requestPermission, rescheduleAll } from '../../services/notifications';
import { haptic } from '../../services/haptics';

const SLOTS = [
  { key: 'morning', label: 'Morning', detail: 'Around 8:00', time: '08:00', icon: 'sunny-outline' },
  { key: 'midday', label: 'Midday', detail: 'Around 12:30', time: '12:30', icon: 'partly-sunny-outline' },
  { key: 'evening', label: 'Evening', detail: 'Around 19:00', time: '19:00', icon: 'moon-outline' },
] as const;

/**
 * Pick a time, then a short "why we remind you" screen before the system
 * permission prompt (asking in context gets far more people to say yes).
 */
export default function RemindersStep() {
  const [slot, setSlot] = useState<(typeof SLOTS)[number]['key'] | null>(null);
  const [priming, setPriming] = useState(false);
  const next = () => router.push('/onboarding/first-win');

  const turnOn = async () => {
    const time = SLOTS.find((s) => s.key === slot)?.time ?? '09:00';
    const granted = await requestPermission();
    // Smart timing starts from the chosen slot and adapts once there is history.
    updateNotificationPrefs({ enabled: granted, goal_reminders: true, daily_reminder_time: time, smart_timing: true, streak_reminders: true, comeback_nudges: true });
    if (granted) {
      haptic.success();
      void rescheduleAll();
    }
    next();
  };

  if (priming) {
    return (
      <OnboardingFrame
        step={5}
        title="Small reminders make habits stick"
        subtitle="A friendly nudge at your time, and one in the evening only if you haven’t checked in. Never more than two a day, and you can turn them off anytime."
        cta="Turn on reminders"
        onContinue={() => void turnOn()}
        secondary={{ label: 'Not now', onPress: next }}
        pulse
      />
    );
  }

  return (
    <OnboardingFrame
      step={5}
      title="When should we remind you?"
      subtitle="We’ll learn your rhythm over time and adjust."
      canContinue={slot !== null}
      onContinue={() => setPriming(true)}
      secondary={{ label: 'I don’t want reminders', onPress: next }}
      pulse={slot}
    >
      <OptionGroup>
        {SLOTS.map((s) => (
          <OptionRow
            key={s.key}
            icon={s.icon}
            label={s.label}
            detail={s.detail}
            selected={slot === s.key}
            onPress={() => {
              haptic.tap();
              setSlot(s.key);
            }}
          />
        ))}
      </OptionGroup>
    </OnboardingFrame>
  );
}
