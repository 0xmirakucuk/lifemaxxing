import { router } from 'expo-router';
import { useEffect } from 'react';
import { OnboardingFrame, OptionGroup, OptionRow } from '../../components/OnboardingFrame';
import { Txt, type IconName } from '../../components/ui';
import { applyPlan, MOTIVATIONS, suggestPlan } from '../../features/onboarding';
import { haptic } from '../../services/haptics';
import { useOnboarding } from '../../stores/onboarding';
import { toast } from '../../stores/ui';
import { spacing } from '../../theme/tokens';

const recurrenceLabel = (kind: string) => (kind === 'weekly' ? 'Once a week' : 'Every day');

export default function PlanStep() {
  const { motivations, minutes, drafts, set } = useOnboarding();

  // Build the suggestions from the answers (rebuilt if an earlier answer changed).
  useEffect(() => {
    if (!drafts.length) set({ drafts: suggestPlan(motivations, minutes ?? 10) });
  }, [drafts.length, motivations, minutes, set]);

  const chosen = drafts.filter((d) => d.selected).length;
  const next = () => {
    try {
      applyPlan(motivations, drafts);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not create your goals', 'error');
      return;
    }
    router.push('/onboarding/reminders');
  };

  return (
    <OnboardingFrame
      step={4}
      title="Here’s a plan made for you"
      subtitle="Uncheck anything that doesn’t fit. You can edit or add goals anytime."
      cta={chosen ? `Start with ${chosen} goal${chosen === 1 ? '' : 's'}` : 'Continue without goals'}
      onContinue={next}
      pulse={chosen}
    >
      <OptionGroup inset={22 + spacing.md}>
        {drafts.map((d) => {
          const m = MOTIVATIONS.find((x) => x.key === d.motivation)!;
          return (
            <OptionRow
              key={d.key}
              icon={m.icon as IconName}
              label={d.template.title}
              detail={`${m.area.name} · ${recurrenceLabel(d.template.recurrence.kind)}`}
              selected={d.selected}
              multi
              onPress={() => {
                haptic.tap();
                set({ drafts: drafts.map((x) => (x.key === d.key ? { ...x, selected: !x.selected } : x)) });
              }}
            />
          );
        })}
      </OptionGroup>
      <Txt variant="caption" tone="muted" style={{ marginTop: spacing.md, paddingHorizontal: spacing.xs }}>
        Sized for about {minutes ?? 10} minutes a day.
      </Txt>
    </OnboardingFrame>
  );
}
