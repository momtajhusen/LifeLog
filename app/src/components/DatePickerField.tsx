import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon } from '@/components/Icon';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function parseYmd(value?: string | null): { year: number; month: number; day: number } | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatDisplay(value?: string | null): string {
  const parsed = parseYmd(value);
  if (!parsed) return value?.trim() || '';
  return `${parsed.day} ${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

type Props = {
  value?: string;
  onChange: (next: string) => void;
  placeholder?: string;
  title?: string;
  error?: string;
  allowClear?: boolean;
};

export function DatePickerField({
  value,
  onChange,
  placeholder = 'Select date',
  title = 'Select date',
  error,
  allowClear = true,
}: Props) {
  const { colors, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);

  const today = useMemo(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
  }, []);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'days' | 'years'>('days');
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.month);

  const selected = parseYmd(value);

  const openPicker = () => {
    const base = parseYmd(value) ?? today;
    setViewYear(base.year);
    setViewMonth(base.month);
    setMode('days');
    setOpen(true);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<number | null> = [];
    for (let i = 0; i < firstDow; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = today.year + 30; y >= 1950; y--) arr.push(y);
    return arr;
  }, [today.year]);

  const pickDay = (day: number) => {
    onChange(formatYmd(viewYear, viewMonth, day));
    setOpen(false);
  };

  const pickToday = () => {
    onChange(formatYmd(today.year, today.month, today.day));
    setOpen(false);
  };

  const display = formatDisplay(value);

  return (
    <View>
      <Pressable
        onPress={openPicker}
        style={({ pressed }) => [
          styles.trigger,
          Boolean(error) && { borderColor: colors.danger },
          pressed && { opacity: 0.9 },
        ]}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        <Icon
          name="event"
          size={19}
          color={display ? colors.primary : colors.subtle}
        />
        <Text
          style={[
            styles.triggerText,
            !display && { color: colors.subtle },
          ]}
          numberOfLines={1}
        >
          {display || placeholder}
        </Text>
        {allowClear && display ? (
          <Pressable
            onPress={() => onChange('')}
            hitSlop={10}
            accessibilityLabel="Clear date"
          >
            <Icon name="close" size={18} color={colors.muted} />
          </Pressable>
        ) : (
          <Icon name="expand-more" size={20} color={colors.muted} />
        )}
      </Pressable>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
              <Pressable
                onPress={() => setOpen(false)}
                hitSlop={10}
                accessibilityLabel="Close calendar"
              >
                <Icon name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.navRow}>
              <Pressable
                onPress={prevMonth}
                style={({ pressed }) => [
                  styles.navBtn,
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityLabel="Previous month"
              >
                <Icon name="chevron-left" size={22} color={colors.ink} />
              </Pressable>

              <Pressable
                onPress={() => setMode((m) => (m === 'days' ? 'years' : 'days'))}
                style={({ pressed }) => [
                  styles.monthYearBtn,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={styles.monthYearText}>
                  {MONTHS[viewMonth]} {viewYear}
                </Text>
                <Icon
                  name={mode === 'years' ? 'expand-less' : 'expand-more'}
                  size={18}
                  color={colors.primary}
                />
              </Pressable>

              <Pressable
                onPress={nextMonth}
                style={({ pressed }) => [
                  styles.navBtn,
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityLabel="Next month"
              >
                <Icon name="chevron-right" size={22} color={colors.ink} />
              </Pressable>
            </View>

            {mode === 'years' ? (
              <View style={{ gap: space.md }}>
                <View style={styles.monthGrid}>
                  {MONTHS_SHORT.map((label, idx) => {
                    const active = idx === viewMonth;
                    return (
                      <Pressable
                        key={label}
                        onPress={() => {
                          setViewMonth(idx);
                          setMode('days');
                        }}
                        style={[
                          styles.monthPill,
                          active && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthPillText,
                            active && { color: colors.onPrimary },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <ScrollView
                  style={styles.yearScroll}
                  contentContainerStyle={styles.yearGrid}
                  showsVerticalScrollIndicator
                >
                  {years.map((y) => {
                    const active = y === viewYear;
                    return (
                      <Pressable
                        key={y}
                        onPress={() => {
                          setViewYear(y);
                          setMode('days');
                        }}
                        style={[
                          styles.yearPill,
                          active && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.yearPillText,
                            active && { color: colors.onPrimary },
                          ]}
                        >
                          {y}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : (
              <View>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((d) => (
                    <Text key={d} style={styles.weekLabel}>
                      {d}
                    </Text>
                  ))}
                </View>

                <View style={styles.dayGrid}>
                  {cells.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty-${idx}`} style={styles.dayCell} />;
                    }
                    const isSelected =
                      selected?.year === viewYear &&
                      selected?.month === viewMonth &&
                      selected?.day === day;
                    const isToday =
                      today.year === viewYear &&
                      today.month === viewMonth &&
                      today.day === day;
                    return (
                      <Pressable
                        key={`day-${day}`}
                        onPress={() => pickDay(day)}
                        style={({ pressed }) => [
                          styles.dayCell,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <View
                          style={[
                            styles.dayInner,
                            isToday &&
                              !isSelected && {
                                borderWidth: 1.5,
                                borderColor: colors.primary,
                              },
                            isSelected && { backgroundColor: colors.primary },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              isToday && !isSelected && { color: colors.primary },
                              isSelected && { color: colors.onPrimary },
                            ]}
                          >
                            {day}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={styles.footer}>
              <Pressable onPress={pickToday} style={styles.footerBtn}>
                <Text style={[styles.footerBtnText, { color: colors.primary }]}>
                  Today
                </Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                {allowClear && value ? (
                  <Pressable
                    onPress={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    style={styles.footerBtn}
                  >
                    <Text style={[styles.footerBtnText, { color: colors.muted }]}>
                      Clear
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setOpen(false)}
                  style={styles.footerBtn}
                >
                  <Text style={[styles.footerBtnText, { color: colors.ink }]}>
                    Close
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return StyleSheet.create({
    trigger: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      minHeight: 48,
      paddingHorizontal: space.md,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputFill,
    },
    triggerText: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.ink,
    },
    errorText: {
      marginTop: 4,
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.danger,
    },
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: space.lg,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: space.lg,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.shadowRaised,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: space.md,
    },
    title: {
      fontFamily: fonts.bold,
      fontSize: 17,
      color: colors.ink,
    },
    navRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: space.md,
    },
    navBtn: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceMuted,
    },
    monthYearBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: space.md,
      paddingVertical: 6,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
    },
    monthYearText: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.primaryInk,
    },
    weekRow: {
      flexDirection: 'row',
      marginBottom: space.xs,
    },
    weekLabel: {
      width: '14.2857%',
      textAlign: 'center',
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.subtle,
    },
    dayGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    dayCell: {
      width: '14.2857%',
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayInner: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayText: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.ink,
    },
    monthGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    monthPill: {
      width: '23%',
      paddingVertical: 8,
      borderRadius: radius.md,
      alignItems: 'center',
      backgroundColor: colors.surfaceMuted,
    },
    monthPillText: {
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: colors.ink,
    },
    yearScroll: {
      maxHeight: 190,
    },
    yearGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      paddingBottom: space.xs,
    },
    yearPill: {
      width: '23%',
      paddingVertical: 8,
      borderRadius: radius.md,
      alignItems: 'center',
      backgroundColor: colors.surfaceMuted,
    },
    yearPillText: {
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: colors.ink,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: space.md,
      paddingTop: space.sm,
      borderTopWidth: 1,
      borderTopColor: colors.outline,
    },
    footerBtn: {
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    footerBtnText: {
      fontFamily: fonts.bold,
      fontSize: 14,
    },
  });
}
