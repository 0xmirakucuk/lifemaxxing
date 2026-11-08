import { Linking, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Icon, Pressy, Txt } from './ui';

/**
 * Small, dependable Markdown renderer for notes: headings, paragraphs,
 * bullet/numbered lists, checklists (tappable), quotes, links, bold/italic.
 */
type Block =
  | { t: 'h'; level: number; text: string }
  | { t: 'p'; text: string }
  | { t: 'li'; text: string; ordered?: string }
  | { t: 'check'; text: string; checked: boolean; line: number }
  | { t: 'quote'; text: string }
  | { t: 'hr' }
  | { t: 'space' };

export function parseMarkdown(src: string): Block[] {
  const out: Block[] = [];
  src.split('\n').forEach((raw, line) => {
    const l = raw.trimEnd();
    let m: RegExpExecArray | null;
    if (!l.trim()) out.push({ t: 'space' });
    else if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) out.push({ t: 'h', level: m[1].length, text: m[2] });
    else if ((m = /^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/.exec(l))) out.push({ t: 'check', checked: m[1] !== ' ', text: m[2], line });
    else if ((m = /^\s*[-*]\s+(.*)$/.exec(l))) out.push({ t: 'li', text: m[1] });
    else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(l))) out.push({ t: 'li', text: m[2], ordered: m[1] });
    else if ((m = /^>\s?(.*)$/.exec(l))) out.push({ t: 'quote', text: m[1] });
    else if (/^(-{3,}|\*{3,})$/.test(l.trim())) out.push({ t: 'hr' });
    else out.push({ t: 'p', text: l });
  });
  // collapse repeated blank lines
  return out.filter((b, i) => !(b.t === 'space' && out[i - 1]?.t === 'space'));
}

/** Toggles the checkbox on a given source line. */
export function toggleChecklistLine(src: string, line: number): string {
  const lines = src.split('\n');
  const l = lines[line];
  if (l === undefined) return src;
  lines[line] = l.replace(/\[( |x|X)\]/, (s) => (s === '[ ]' ? '[x]' : '[ ]'));
  return lines.join('\n');
}

function Inline({ text, tone }: { text: string; tone?: 'muted' }) {
  const { c } = useTheme();
  const parts: React.ReactNode[] = [];
  const re = /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|https?:\/\/[^\s)]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2] && m[3]) {
      const url = m[3];
      parts.push(
        <Txt key={k++} tone="accent" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(url).catch(() => undefined)} accessibilityRole="link">
          {m[2]}
        </Txt>,
      );
    } else if (m[4]) parts.push(<Txt key={k++} style={{ fontFamily: 'Inter_600SemiBold' }}>{m[4]}</Txt>);
    else if (m[5]) parts.push(<Txt key={k++} style={{ fontStyle: 'italic' }}>{m[5]}</Txt>);
    else {
      const url = m[0];
      parts.push(
        <Txt key={k++} tone="accent" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(url).catch(() => undefined)} accessibilityRole="link">
          {url}
        </Txt>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <Txt tone={tone} style={{ color: tone ? undefined : c.text }}>{parts}</Txt>;
}

export function Markdown({ source, onToggle }: { source: string; onToggle?: (line: number) => void }) {
  const { c } = useTheme();
  const blocks = parseMarkdown(source);
  if (!source.trim()) return <Txt tone="faint">Nothing written yet.</Txt>;
  return (
    <View>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h':
            return (
              <Txt key={i} variant={b.level === 1 ? 'display' : b.level === 2 ? 'title' : 'heading'} style={{ marginTop: spacing.md, marginBottom: spacing.xs }} accessibilityRole="header">
                {b.text}
              </Txt>
            );
          case 'p':
            return (
              <View key={i} style={{ marginBottom: spacing.xs }}>
                <Inline text={b.text} />
              </View>
            );
          case 'li':
            return (
              <View key={i} style={styles.li}>
                <Txt tone="muted" style={{ width: 20 }}>
                  {b.ordered ? `${b.ordered}.` : '•'}
                </Txt>
                <View style={{ flex: 1 }}>
                  <Inline text={b.text} />
                </View>
              </View>
            );
          case 'check':
            return (
              <Pressy
                key={i}
                disabled={!onToggle}
                onPress={() => onToggle?.(b.line)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: b.checked }}
                accessibilityLabel={b.text || 'Checklist item'}
                style={styles.li}
              >
                <View style={[styles.box, { borderColor: b.checked ? c.success : c.border, backgroundColor: b.checked ? c.success : 'transparent' }]}>
                  {b.checked ? <Icon name="checkmark" size={13} color={c.onAccent} /> : null}
                </View>
                <View style={{ flex: 1, opacity: b.checked ? 0.6 : 1 }}>
                  <Inline text={b.text} />
                </View>
              </Pressy>
            );
          case 'quote':
            return (
              <View key={i} style={[styles.quote, { borderColor: c.accent }]}>
                <Txt variant="quote">{b.text}</Txt>
              </View>
            );
          case 'hr':
            return <View key={i} style={{ height: 1, backgroundColor: c.border, marginVertical: spacing.md }} />;
          default:
            return <View key={i} style={{ height: spacing.sm }} />;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  li: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, marginBottom: spacing.xs, paddingVertical: 2 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm, marginTop: 1 },
  quote: { borderLeftWidth: 3, paddingLeft: spacing.md, marginVertical: spacing.sm },
});
