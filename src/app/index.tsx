import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AmbientBackground } from "@/components/ambient-background";
import { GlassFabMenu } from "@/components/glass-fab-menu";
import { GlassHeader, HEADER_HEIGHT } from "@/components/glass-header";
import { GlassScope } from "@/components/glass/blur-target";
import { HabitCard } from "@/components/habit-card";
import { PillarSummary } from "@/components/pillar-summary";
import { ThemedText } from "@/components/themed-text";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { initialHabits } from "@/data/habits";

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const [habits, setHabits] = useState(initialHabits);

  const done = habits.filter((h) => h.done).length;
  const progress = habits.length ? done / habits.length : 0;
  const todo = habits.filter((h) => !h.done);
  const completed = habits.filter((h) => h.done);

  const toggle = (id: string) =>
    setHabits((list) =>
      list.map((h) => (h.id === id ? { ...h, done: !h.done } : h)),
    );

  const date = new Date().toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <GlassScope>
      <View style={styles.screen}>
        {/* 1. Canlı arka plan — camın kıracağı renk */}
        <AmbientBackground energy={progress} />

        {/* 2. İçerik katmanı — header ve tab bar'ın altından akar */}
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + HEADER_HEIGHT + Spacing.three,
              paddingBottom: BottomTabInset + Spacing.six * 1.5,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <ThemedText type="caption" themeColor="textSecondary">
              {date}
            </ThemedText>
            <ThemedText type="largeTitle">
              {done === habits.length
                ? "Günü kazandın."
                : `${habits.length - done} adım kaldı`}
            </ThemedText>
          </View>

          <PillarSummary habits={habits} />

          {todo.length > 0 && (
            <Section title="Sıradaki">
              {todo.map((h) => (
                <HabitCard key={h.id} habit={h} onToggle={toggle} />
              ))}
            </Section>
          )}

          {completed.length > 0 && (
            <Section title="Tamamlanan">
              {completed.map((h) => (
                <HabitCard key={h.id} habit={h} onToggle={toggle} />
              ))}
            </Section>
          )}
        </ScrollView>

        {/* 3. Kontrol katmanı — cam */}
        <GlassHeader
          title="Bugün"
          subtitle={`${done}/${habits.length}`}
          progress={progress}
          streak={12}
        />
        <GlassFabMenu
          actions={[
            {
              key: "habit",
              label: "Alışkanlık",
              icon: { ios: "repeat", android: "repeat", web: "repeat" },
            },
            {
              key: "goal",
              label: "Hedef",
              icon: { ios: "flag.fill", android: "flag", web: "flag" },
            },
            {
              key: "note",
              label: "Günlük",
              icon: {
                ios: "square.and.pencil",
                android: "edit_note",
                web: "edit_note",
              },
            },
          ]}
        />
      </View>
    </GlassScope>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <ThemedText
        type="caption"
        themeColor="textSecondary"
        style={styles.sectionTitle}
      >
        {title}
      </ThemedText>
      <View style={styles.list}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  hero: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.one,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.two,
  },
  list: {
    gap: Spacing.two,
  },
});
