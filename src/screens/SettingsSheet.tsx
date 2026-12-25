import type { RestorableState } from '../backup-format';
import { normalizeRecipientName, recipientNameLimit } from '../personalization';
import { Button } from '../components/Button';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '../components/Sheet';
import { Text } from '../components/Text';
import { PressableScale } from '../components/PressableScale';
import { useToast } from '../components/Toast';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { Reminders, State } from '../storage';
import { paletteKeys, paletteNames, palettes, type PaletteKey } from '../palettes';
import { ensurePermission, syncReminders } from '../notifications';
import { exportBackup, importBackup } from '../backup';

type Props = {
  visible: boolean;
  onClose: () => void;
  state: State;
  setReminders: (next: Reminders) => void;
  saveNames: (name: string, nickname: string) => Promise<boolean>;
  setPalette: (palette: PaletteKey) => void;
  setWaterTarget: (value: number) => void;
  restore: (state: RestorableState) => Promise<boolean>;
};

const shiftTime = (value: string, minutes: number) => {
  const [hour, minute] = value.split(':').map((part) => Number.parseInt(part, 10));
  const total = (hour * 60 + minute + minutes + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

const prettyTime = (value: string) => {
  const [hour, minute] = value.split(':').map((part) => Number.parseInt(part, 10));
  const suffix = hour < 12 ? 'ص' : 'م';
  return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, '0')} ${suffix}`;
};

export function SettingsSheet({ visible, onClose, state, setReminders, saveNames, setPalette, setWaterTarget, restore }: Props) {
  const { colors, name: mode } = useTheme();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const reminders = state.reminders;
  const lock = useRef(false);
  const [notice, setNotice] = useState('');
  const [name, setName] = useState(state.recipientName);
  const [nickname, setNickname] = useState(state.recipientNickname);
  const [nameNotice, setNameNotice] = useState('');
  useEffect(() => {
    if (visible) { setName(state.recipientName); setNickname(state.recipientNickname); setNameNotice(''); }
  }, [visible, state.recipientName, state.recipientNickname]);

  async function saveIdentity() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const cleanName = normalizeRecipientName(name, '');
    const cleanNickname = normalizeRecipientName(nickname, '');
    const saved = await saveNames(cleanName, cleanNickname);
    if (saved) { setName(cleanName); setNickname(cleanNickname); }
    setNameNotice(saved ? 'الأسماء اتحفظت.' : 'معرفتش أحفظ الأسماء. جرّبي تاني.');
    lock.current = false;
    setBusy(false);
  }

  // Turning anything on asks for the notification permission once and then
  // re-places the whole schedule from the settings.
  const apply = async (next: Reminders) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    const wants = next.water || next.morning || next.evening;
    try {
      const newlyEnabled = (next.water && !reminders.water) || (next.morning && !reminders.morning) || (next.evening && !reminders.evening);
      if (newlyEnabled && !(await ensurePermission())) {
        setNotice(Platform.OS === 'web' ? 'التذكيرات بتشتغل على الموبايل بس.' : 'اسمحي بالإشعارات من إعدادات الموبايل الأول.');
        return;
      }
      if (wants || reminders.water || reminders.morning || reminders.evening) await syncReminders(next);
      setReminders(next);
      setNotice('الإعدادات اتحدّثت.');
    } catch {
      try { await syncReminders(reminders); } catch { /* Report that setup could not be verified. */ }
      setNotice('معرفتش أظبط التذكيرات. راجعي إعدادات الإشعارات وجربي تاني.');
    } finally {
      lock.current = false;
      setBusy(false);
    }

  };

  return (
    <Sheet visible={visible} onClose={onClose} title="الإعدادات" subtitle="كل حاجة بتتحفظ على موبايلك">
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="person-outline" title="أسماء الترحيب" hint="دي الأسماء اللي هيناديكي بيها. سيبِ أي خانة فاضية لو مش عايزة." />
        <NameField id="recipient-name" label="اسمك" value={name} setValue={setName} disabled={busy} />
        <NameField id="recipient-nickname" label="اسم تاني أو لقب" value={nickname} setValue={setNickname} disabled={busy} />
        <Button testID="save-names" label="احفظي الأسماء" tone="soft" onPress={saveIdentity} />
        {nameNotice ? <Text variant="caption" accessibilityLiveRegion="polite">{nameNotice}</Text> : null}
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="color-palette-outline" title="لون التطبيق" hint="اللون بيتغيّر في كل الشاشات، وتقدمك بيفضل زي ما هو." />
        <View style={styles.palettes}>
          {paletteKeys.map((key) => {
            const swatch = palettes[key][mode];
            const selected = state.palette === key;
            return (
              <View key={key} style={styles.paletteSlot}>
              <PressableScale
                testID={`palette-${key}`}
                haptic
                scaleTo={0.96}
                onPress={() => setPalette(key)}
                style={[styles.paletteOption, { backgroundColor: swatch.bg, borderColor: selected ? swatch.accent : swatch.border, borderWidth: selected ? 2 : StyleSheet.hairlineWidth }]}
              >
                <View style={[styles.stripes, { borderColor: swatch.border }]}>
                  <View style={{ flex: 1, backgroundColor: swatch.bg }} />
                  <View style={{ flex: 1, backgroundColor: swatch.cardAlt }} />
                  <View style={{ flex: 1, backgroundColor: swatch.accent }} />
                </View>
                <Text numberOfLines={1} style={{ width: '100%', fontFamily: 'Cairo_700Bold', fontSize: 11.5, color: selected ? swatch.accentInk : swatch.muted, textAlign: 'center' }}>{paletteNames[key]}</Text>
              </PressableScale>
              </View>
            );
          })}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="water" title="تذكير المية" hint="من 9 الصبح لـ9 بالليل" />
        <View style={styles.control}>
          <Switch
            testID="switch-water"
            disabled={busy}
            value={reminders.water}
            onValueChange={(value) => apply({ ...reminders, water: value })}
            trackColor={{ true: colors.accent, false: colors.border }}
            thumbColor="#FFFFFF"
          />
          <Stepper
            testID="water-step"
            label={`كل ${reminders.waterEveryHours} ساعة`}
            onMinus={() => apply({ ...reminders, waterEveryHours: Math.max(1, reminders.waterEveryHours - 1) })}
            onPlus={() => apply({ ...reminders, waterEveryHours: Math.min(3, reminders.waterEveryHours + 1) })}
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="flag-outline" title="هدف المية" hint="الهدف اللي بيحسب اليوم الكامل" />
        <View style={styles.control}>
          <Stepper
            testID="water-target"
            label={`${state.waterTarget} كوباية`}
            onMinus={() => setWaterTarget(Math.max(4, state.waterTarget - 1))}
            onPlus={() => setWaterTarget(Math.min(12, state.waterTarget + 1))}
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="sunny" title="أذكار الصباح" hint="تذكير واحد في اليوم" />
        <View style={styles.control}>
          <Switch
            testID="switch-morning"
            disabled={busy}
            value={reminders.morning}
            onValueChange={(value) => apply({ ...reminders, morning: value })}
            trackColor={{ true: colors.accent, false: colors.border }}
            thumbColor="#FFFFFF"
          />
          <Stepper
            testID="morning-step"
            label={prettyTime(reminders.morningAt)}
            onMinus={() => apply({ ...reminders, morningAt: shiftTime(reminders.morningAt, -30) })}
            onPlus={() => apply({ ...reminders, morningAt: shiftTime(reminders.morningAt, 30) })}
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="moon" title="أذكار المساء" hint="تذكير واحد في اليوم" />
        <View style={styles.control}>
          <Switch
            testID="switch-evening"
            disabled={busy}
            value={reminders.evening}
            onValueChange={(value) => apply({ ...reminders, evening: value })}
            trackColor={{ true: colors.accent, false: colors.border }}
            thumbColor="#FFFFFF"
          />
          <Stepper
            testID="evening-step"
            label={prettyTime(reminders.eveningAt)}
            onMinus={() => apply({ ...reminders, eveningAt: shiftTime(reminders.eveningAt, -30) })}
            onPlus={() => apply({ ...reminders, eveningAt: shiftTime(reminders.eveningAt, 30) })}
          />
        </View>
      </View>

      <Text variant="caption">التذكيرات كلها مقفولة في الأول. وقت وصولها ممكن يتأخر حسب إعدادات الموبايل.</Text>
      {notice ? <Text accessibilityLiveRegion="polite" variant="caption">{notice}</Text> : null}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="cloud-download" title="النسخ الاحتياطي" hint="الملف فيه بيانات شخصية، زي الملاحظات وقراءات الصحة. احفظيه في مكان خاص." />
        <View style={styles.actions}>
          <PressableScale
            testID="backup-export"
            haptic
            disabled={busy}
            onPress={async () => {
              if (lock.current) return;
              lock.current = true;
              setBusy(true);
              const result = await exportBackup(state);
              setBusy(false);
              lock.current = false;
              setNotice(result.message);
            }}
            style={[styles.action, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
          >
            <Text numberOfLines={1} style={{ fontFamily: 'Cairo_700Bold', fontSize: 12.5, color: colors.accentInk, textAlign: 'center' }}>
              صدّري نسخة
            </Text>
          </PressableScale>
          <PressableScale
            testID="backup-import"
            haptic
            disabled={busy}
            onPress={async () => {
              if (lock.current) return;
              lock.current = true;
              setBusy(true);
              const result = await importBackup();
              setBusy(false);
              lock.current = false;
              setNotice(result.message);
              const next = result.state;
              if (result.ok && next) {
                setNotice('');
                Alert.alert('ترجّعي النسخة؟', 'النسخة هتحل محل تقدمك وبياناتك الحالية، وإعدادات التذكيرات على الموبايل ده هتفضل زي ما هي.', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'استرجاع', style: 'destructive', onPress: async () => {
                    if (await restore(next)) { onClose(); toast.show('بياناتك رجعت.'); }
                    else setNotice('معرفتش أحفظ البيانات المسترجعة.');
                  } },
                ]);
              }
            }}
            style={[styles.action, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
          >
            <Text numberOfLines={1} style={{ fontFamily: 'Cairo_700Bold', fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
              رجّعي نسخة
            </Text>
          </PressableScale>
        </View>
        {busy ? <Text variant="caption">لحظة…</Text> : null}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Row icon="information-circle" title="تذكرة شفاء" hint="نسخة 1.6.0 · كل البيانات على الموبايل، مفيش سيرفر" />
      </View>
    </Sheet>
  );
}

function NameField({ id, label, value, setValue, disabled }: { id: string; label: string; value: string; setValue: (value: string) => void; disabled: boolean }) {
  const { colors } = useTheme();
  return <View style={{ gap: space.xs }}>
    <Text variant="label">{label}</Text>
    <TextInput testID={id} accessibilityLabel={label} value={value} onChangeText={setValue} maxLength={recipientNameLimit} editable={!disabled} style={[styles.nameField, { color: colors.text, backgroundColor: colors.cardAlt, borderColor: colors.hairline }]} />
  </View>;
}

function Row({ icon, title, hint }: { icon: keyof typeof Ionicons.glyphMap; title: string; hint: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
        <Ionicons name={icon} size={16} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="title" style={{ fontSize: 16 }}>{title}</Text>
        <Text variant="caption">{hint}</Text>
      </View>
    </View>
  );
}

function Stepper({ label, onMinus, onPlus, testID }: { label: string; onMinus: () => void; onPlus: () => void; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stepper}>
      <PressableScale testID={testID ? `${testID}-minus` : undefined} onPress={onMinus} style={[styles.step, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
        <Ionicons name="remove" size={14} color={colors.muted} />
      </PressableScale>
      <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 12.5, color: colors.text, minWidth: 66, textAlign: 'center' }}>{label}</Text>
      <PressableScale testID={testID ? `${testID}-plus` : undefined} onPress={onPlus} style={[styles.step, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
        <Ionicons name="add" size={14} color={colors.muted} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  nameField: { minWidth: 0, borderWidth: 1, borderRadius: radius.sm, padding: space.sm, fontFamily: 'Cairo_400Regular', textAlign: 'right', fontSize: 14, minHeight: 44 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: space.md, gap: space.sm },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  iconWrap: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  control: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  stepper: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.xs },
  step: { width: 30, height: 30, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row-reverse', gap: space.sm },
  palettes: { flexDirection: 'row-reverse', gap: space.sm, justifyContent: 'space-between' },
  paletteSlot: { flex: 1, minWidth: 0 },
  paletteOption: { width: '100%', borderRadius: radius.sm, padding: 6, gap: 6 },
  stripes: { height: 34, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  action: { flex: 1, paddingVertical: 11, paddingHorizontal: 10, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
});
