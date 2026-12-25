import { settleClock, type DailyData } from './src/daily';
import { Flashcards, StudyTimer, Vitamins } from './src/screens/DailyTools';
import { recipientDisplay } from './src/personalization';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, PanResponder, Platform, Pressable, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { fonts, radius, space } from './src/theme';
import { palettes } from './src/palettes';
import { ThemeProvider, useTheme } from './src/theme-context';
import { emptyState, loadState, saveState, stampDay, State, today, withDailyReset } from './src/storage';
import { useAppFonts } from './src/fonts';
import { Text } from './src/components/Text';
import { PressableScale } from './src/components/PressableScale';
import { Sheet } from './src/components/Sheet';
import { ToastProvider } from './src/components/Toast';
import { HomeScreen, type ToolKey } from './src/screens/HomeScreen';
import { AzkarScreen } from './src/screens/AzkarScreen';
import { MoodScreen } from './src/screens/MoodScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { HealthScreen } from './src/screens/HealthScreen';
import { Onboarding } from './src/screens/Onboarding';
import { SettingsSheet } from './src/screens/SettingsSheet';
import { KhatmaTool, NamesTool, TasbeehTool } from './src/screens/Tools';
import { BreathTool, ExamsTool, WeeklySummary } from './src/screens/Extras';
import { GardenTool } from './src/screens/Garden';
import { NoteBookTool } from './src/screens/Notebook';
import { GlossaryTool, StatsTool } from './src/screens/Study';
import { DoseTool } from './src/screens/DoseScreen';
import { CasesTool } from './src/screens/CasesScreen';
import { ContactTool } from './src/screens/ContactScreen';
import { configureForeground } from './src/notifications';

type TabKey = 'home' | 'azkar' | 'mood' | 'tasks' | 'health';
const toolCopy: Record<ToolKey, [string, string]> = {
  tasbeeh: ['المسبحة', 'عدّي على راحتك'], khatma: ['ختمتي', 'كل صفحة بتتحسب'], names: ['من أسماء الله', 'مختارات من الموقع · 12 اسم'],
  flash: ['فلاش كاردز', 'اختبري نفسك، وارجعي للصعب بعدين'], study: ['وقت المذاكرة', 'جلسة واحدة في كل مرة'], vitamins: ['سجل الفيتامينات', 'علّمي اللي أخدتيه النهاردة'],
  breath: ['تمرين التنفس', 'شهيق ٤ · حبسة ٢ · زفير ٦'], exams: ['عدّاد الامتحانات', 'كام يوم فاضل لكل امتحان'], summary: ['ملخص الأسبوع', 'آخر ٧ أيام في نظرة'], garden: ['حديقتك', 'كل يوم كامل بيفتح وردة'], notes: ['دفتر ملاحظاتك', 'عنوان وجسم، وكل حاجة محفوظة'], glossary: ['مصطلحات تمريض', 'أساسيات أولى، عربي وإنجليزي'], stats: ['إحصائياتي', 'كل اللي جمعتيه من أول يوم'],
  dose: ['حاسبة الجرعات', 'من الوزن للجرعة، بالخطوات'], cases: ['دفتر المحاضرات والعملي', 'صور وملاحظات، وترجعي لها بعدين'], contact: ['كلمني', 'كلمة واحدة تفصلنا'],
};

const TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'home', label: 'الرئيسية', icon: 'home-outline', activeIcon: 'home' },
  { key: 'azkar', label: 'أذكار', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { key: 'mood', label: 'مزاج', icon: 'heart-outline', activeIcon: 'heart' },
  { key: 'tasks', label: 'مهام', icon: 'checkmark-done-outline', activeIcon: 'checkmark-done' },
  { key: 'health', label: 'صحة', icon: 'medkit-outline', activeIcon: 'medkit' },
];

export default function App() {
  const [fontsLoaded] = useAppFonts();
  const [state, setState] = useState<State>(emptyState);
  const stateRef = useRef<State>(emptyState);
  const commit = useCallback((mutate: (current: State) => State) => {
    const previous = stateRef.current;
    const next = mutate(previous);
    if (next === previous) return Promise.resolve(true);
    stateRef.current = next;
    setState(next);
    return saveState(next).then(saved => {
      if (!saved && stateRef.current === next) { stateRef.current = previous; setState(previous); }
      return saved;
    });
  }, []);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<TabKey>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tool, setTool] = useState<ToolKey | null>(null);

  useEffect(() => {
    let active = true;
    const hydration = loadState().then((value) => {
      if (active) { stateRef.current = value; setState(value); setLoaded(true); }
    });
    const delay = new Promise<void>((resolve) => setTimeout(resolve, 550));
    Promise.all([hydration, delay]).then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    configureForeground();
  }, []);

  const update = useCallback((patch: Partial<State>) => {
    void commit(previous => stampDay({ ...withDailyReset(previous), ...patch }));
  }, [commit]);

  const changeDaily = useCallback((fn: (data: DailyData) => DailyData) => {
    void commit(previous => {
      const daily = fn(settleClock(previous.daily, Date.now(), today));
      return daily === previous.daily ? previous : { ...previous, daily };
    });
  }, [commit]);

  useEffect(() => {
    if (!loaded || state.daily.clock.endsAt === null) return;
    const refresh = () => changeDaily(d => d);
    const deadline = state.daily.clock.endsAt;
    const timer = setTimeout(refresh, Math.min(2_147_483_647, Math.max(5, deadline - Date.now() + 25)));
    const subscription = AppState.addEventListener('change', value => { if (value === 'active') refresh(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [loaded, state.daily.clock.endsAt, changeDaily]);

  const toggleTheme = useCallback(() => {
    void commit(previous => ({ ...previous, theme: previous.theme === 'day' ? 'night' : 'day' }));
  }, [commit]);

  // All five screens stay built. The one you are on reads the live state; the
  // others keep the last state they were shown with, so a tap that changes the
  // state never re-renders four screens you cannot see.
  const frozen = useRef<Partial<Record<TabKey, State>>>({});
  const stateFor = (key: TabKey) => {
    if (key === tab) return state;
    if (!frozen.current[key]) frozen.current[key] = state;
    return frozen.current[key] as State;
  };
  useEffect(() => {
    frozen.current[tab] = state;
  }, [tab, state]);

  const screens = useMemo<Record<TabKey, React.ReactNode>>(
    () => ({
      home: <HomeScreen state={stateFor('home')} update={update} changeDaily={changeDaily} onOpenTool={setTool} />,
      azkar: <AzkarScreen state={stateFor('azkar')} update={update} />,
      mood: <MoodScreen state={stateFor('mood')} update={update} changeDaily={changeDaily} />,
      tasks: <TasksScreen state={stateFor('tasks')} update={update} />,
      health: <HealthScreen state={stateFor('health')} update={update} />,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tab, state, update, changeDaily]
  );

  if (!fontsLoaded || !ready) {
    return <LaunchScreen recipientName={loaded ? recipientDisplay(state.recipientName, state.recipientNickname) : undefined} />;
  }

  return (
    <ThemeProvider name={state.theme} palette={state.palette} toggle={toggleTheme}>
      <ToastProvider>
        {state.onboarded ? (
          <>
            <AppShell
              tab={tab}
              setTab={setTab}
              toggleTheme={toggleTheme}
              onOpenSettings={() => setSettingsOpen(true)}
              screens={screens}
            />

            <SettingsSheet
              visible={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              state={state}
              saveNames={(recipientName, recipientNickname) => commit(current => ({ ...current, recipientName, recipientNickname }))}
              setPalette={(palette) => update({ palette })}
              setWaterTarget={(waterTarget) => update({ waterTarget })}
              setReminders={(next) => update({ reminders: next })}
              restore={(next) => commit(current => stampDay(withDailyReset({ ...next, daily: next.daily ? { ...next.daily, clock: { ...next.daily.clock, endsAt: null } } : current.daily, recipientName: next.recipientName ?? current.recipientName, recipientNickname: next.recipientNickname ?? current.recipientNickname, palette: next.palette ?? current.palette, waterTarget: next.waterTarget ?? current.waterTarget, reminders: current.reminders, onboarded: true })))}
            />

            <Sheet
              visible={tool !== null}
              onClose={() => setTool(null)}
              title={tool ? toolCopy[tool][0] : ''}
              subtitle={tool ? toolCopy[tool][1] : undefined}
            >
              {tool === 'tasbeeh' ? <TasbeehTool count={state.tasbeeh} setCount={(value) => update({ tasbeeh: value })} /> : null}
              {tool === 'khatma' ? <KhatmaTool pages={state.khatma} setPages={(value) => update({ khatma: value })} /> : null}
              {tool === 'flash' ? <Flashcards daily={state.daily} change={changeDaily} /> : null}
              {tool === 'study' ? <StudyTimer daily={state.daily} change={changeDaily} /> : null}
              {tool === 'vitamins' ? <Vitamins daily={state.daily} change={changeDaily} /> : null}
              {tool === 'names' ? <NamesTool index={state.nameIndex} setIndex={(value) => update({ nameIndex: value })} /> : null}
              {tool === 'breath' ? <BreathTool daily={state.daily} change={changeDaily} /> : null}
              {tool === 'exams' ? <ExamsTool daily={state.daily} change={changeDaily} /> : null}
              {tool === 'summary' ? <WeeklySummary state={state} /> : null}
              {tool === 'garden' ? <GardenTool state={state} change={changeDaily} /> : null}
              {tool === 'notes' ? <NoteBookTool daily={state.daily} change={changeDaily} /> : null}
              {tool === 'glossary' ? <GlossaryTool /> : null}
              {tool === 'stats' ? <StatsTool state={state} /> : null}
              {tool === 'dose' ? <DoseTool /> : null}
              {tool === 'cases' ? <CasesTool daily={state.daily} change={changeDaily} /> : null}
              {tool === 'contact' ? <ContactTool /> : null}
            </Sheet>
          </>
        ) : (
          <Onboarding recipientName={recipientDisplay(state.recipientName, state.recipientNickname)} onDone={() => update({ onboarded: true })} />
        )}
      </ToastProvider>
    </ThemeProvider>
  );
}

// Switching tabs slides the screen you are leaving out of the way and brings the
// next one in, and the screen you are on stays a normal child of the layout.
// That last part matters on Android: a ScrollView that lives inside an absolutely
// positioned view never receives the scroll gesture, so only the visible screen
// is in normal flow and the others are only kept mounted, off to the side.
function Pager({ tab, setTab, screens }: {
  tab: TabKey;
  setTab: (key: TabKey) => void;
  screens: Record<TabKey, React.ReactNode>;
}) {
  const { width, height } = useWindowDimensions();
  // `tab` is what the bar says is selected; `shown` is what is on stage. They are
  // apart only while a change is animating, so a press in the bar slides too.
  const [shown, setShown] = useState<TabKey>(tab);
  const index = Math.max(0, TABS.findIndex((item) => item.key === shown));
  const indexRef = useRef(index);
  indexRef.current = index;
  const widthRef = useRef(width);
  widthRef.current = width;
  const setTabRef = useRef(setTab);
  setTabRef.current = setTab;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  const slide = useRef(new Animated.Value(0)).current;
  const slideNeighbour = useRef(new Animated.Value(0)).current;
  const [neighbour, setNeighbour] = useState<TabKey | null>(null);
  const neighbourRef = useRef<TabKey | null>(null);
  neighbourRef.current = neighbour;

  const mounted = useRef<Set<TabKey>>(new Set<TabKey>([tab]));
  const [, forceRender] = useState(0);
  mounted.current.add(tab);
  mounted.current.add(shown);

  // Build the other screens one at a time shortly after the first frame, so the
  // first tap on a tab has nothing left to construct.
  useEffect(() => {
    const timers = TABS.map((item, i) =>
      setTimeout(() => {
        if (!mounted.current.has(item.key)) {
          mounted.current.add(item.key);
          forceRender((n) => n + 1);
        }
      }, 300 + i * 130)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const rest = useRef<Animated.CompositeAnimation | null>(null);
  const animateTo = useCallback(
    (to: number, neighbourTo: number, onDone?: () => void) => {
      rest.current?.stop();
      // A long, gentle ease-out instead of a short snap: it keeps moving most of
      // the way, then lands slowly enough that the stop is not visible.
      const settle = { duration: 380, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true } as const;
      rest.current = Animated.parallel([
        Animated.timing(slide, { toValue: to, ...settle }),
        Animated.timing(slideNeighbour, { toValue: neighbourTo, ...settle }),
      ]);
      rest.current.start(({ finished }) => { if (finished) onDone?.(); });
    },
    [slide, slideNeighbour]
  );

  useEffect(() => {
    if (tab === shown) return;
    setShown(tab);
    setNeighbour(null);
    return;
    // eslint-disable-next-line no-unreachable
    const from = TABS.findIndex((item) => item.key === shown);
    const to = TABS.findIndex((item) => item.key === tab);
    const step = to > from ? 1 : -1;
    const w = widthRef.current;
    setNeighbour(tab);
    slide.setValue(0);
    slideNeighbour.setValue(step > 0 ? -w : w);
    animateTo(step > 0 ? w : -w, 0, () => {
      // Read the tab that is current now, not the one this effect started for:
      // a second tap while the first slide runs must not leave a stale screen.
      setShown(tabRef.current);
      slide.setValue(0);
      slideNeighbour.setValue(0);
      setNeighbour(null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > 14 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.6,
      onPanResponderTerminationRequest: () => true,
      onPanResponderGrant: () => {
        rest.current?.stop();
        slide.setValue(0);
      },
      onPanResponderMove: (_event, gesture) => {
        // The app reads right to left, so dragging to the right brings the next tab in.
        const step = gesture.dx > 0 ? 1 : -1;
        const nextIndex = indexRef.current + step;
        const next = nextIndex >= 0 && nextIndex < TABS.length ? TABS[nextIndex].key : null;
        // At the first and last screen there is nothing to bring in, so the page
        // gives only a little, like a page at the end of a book.
        const dx = Math.max(-widthRef.current, Math.min(widthRef.current, next ? gesture.dx : gesture.dx * 0.18));
        if (next !== neighbourRef.current) setNeighbour(next);
        slide.setValue(dx);
        slideNeighbour.setValue(next ? (step > 0 ? dx - widthRef.current : dx + widthRef.current) : 0);
      },
      onPanResponderRelease: (_event, gesture) => {
        const dx = gesture.dx;
        const step = dx > 0 ? 1 : -1;
        const nextIndex = indexRef.current + step;
        const has = nextIndex >= 0 && nextIndex < TABS.length;
        // A short nudge springs back; only a real drag or a real flick moves on.
        const decided = Math.abs(dx) > widthRef.current * 0.32 || (Math.abs(gesture.vx) > 0.6 && Math.abs(dx) > 24);
        const away = step > 0 ? widthRef.current : -widthRef.current;
        if (has && decided) {
          const next = TABS[nextIndex].key;
          animateTo(away, 0, () => {
            setShown(next);
            setTabRef.current(next);
            slide.setValue(0);
            slideNeighbour.setValue(0);
            setNeighbour(null);
          });
        } else {
          animateTo(0, -away, () => setNeighbour(null));
        }
      },
      onPanResponderTerminate: () => animateTo(0, 0, () => setNeighbour(null)),
    })
  ).current;

  const others = TABS.filter((item) => item.key !== shown && item.key !== neighbour && mounted.current.has(item.key));

  return (
    <View style={styles.pager} {...pan.panHandlers} testID="swipe-area">
      {neighbour ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, width, height, transform: [{ translateX: slideNeighbour }] }}
        >
          {screens[neighbour]}
        </Animated.View>
      ) : null}
      {others.map((item) => (
        <View key={item.key} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width, height, opacity: 0 }}>
          {screens[item.key]}
        </View>
      ))}
      <Animated.View testID={`stage-${shown}`} style={{ flex: 1, transform: [{ translateX: slide }] }}>{screens[shown]}</Animated.View>
    </View>
  );
}

function AppShell({ tab, setTab, toggleTheme, onOpenSettings, screens }: {
  tab: TabKey;
  setTab: (key: TabKey) => void;
  toggleTheme: () => void;
  onOpenSettings: () => void;
  screens: Record<TabKey, React.ReactNode>;
}) {
  const { colors, name } = useTheme();
  const dark = name === 'night';

  return (
    <View style={[styles.root, { backgroundColor: colors.bg, direction: 'rtl' } as any]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <Pager tab={tab} setTab={setTab} screens={screens} />

      <View pointerEvents="none" style={[styles.topBar, { backgroundColor: colors.bg }]} />

      <View style={styles.topLeft}>
        <Pressable
          onPress={onOpenSettings}
          testID="settings-open"
          style={[styles.pillButton, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadow }]}
          hitSlop={8}
        >
          <Ionicons name="settings-outline" size={15} color={colors.accent} />
        </Pressable>
        <Pressable
          onPress={toggleTheme}
          testID="theme-toggle"
          style={[styles.pillButton, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadow }]}
          hitSlop={8}
        >
          <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={15} color={colors.accent} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: colors.accentInk, textAlign: 'center' }}>
            {dark ? 'نهار' : 'ليل'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.tabBarWrap} pointerEvents="box-none">
        <View style={[styles.tabBar, { backgroundColor: colors.card + 'F7', borderColor: colors.border, shadowColor: colors.shadow }]}>
          {TABS.map((item) => {
            const active = item.key === tab;
            return (
              <View key={item.key} style={styles.tabSlot}>
                <PressableScale
                  testID={`tab-${item.key}`}
                  haptic
                  scaleTo={0.94}
                  onPress={() => setTab(item.key)}
                  style={styles.tabButton}
                >
                  <Ionicons name={active ? item.activeIcon : item.icon} size={22} color={active ? colors.accent : colors.faint} />
                  <Text style={{ fontFamily: active ? fonts.bodyBold : fonts.body, fontSize: 10.5, marginTop: 2, color: active ? colors.accent : colors.faint, textAlign: 'center' }}>
                    {item.label}
                  </Text>
                </PressableScale>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function LaunchScreen({ recipientName }: { recipientName?: string }) {
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(14)).current;
  const markScale = useRef(new Animated.Value(0.86)).current;
  const palette = palettes.plum.night; // the splash is the same dark brand card in both themes

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(markScale, { toValue: 1, friction: 6, tension: 40, useNativeDriver: true }),
    ]).start();
  }, [fade, rise, markScale]);

  return (
    <LinearGradient colors={[palette.heroFrom, palette.bg]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.launch}>
      <StatusBar barStyle="light-content" />
      <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }], alignItems: 'center', gap: space.md }}>
        <Animated.View style={[styles.logo, { backgroundColor: palette.accent, transform: [{ scale: markScale }] }]}>
          <Ionicons name="heart" size={52} color="#FFFFFF" />
          <View style={styles.logoPlusRow}>
            <View style={styles.logoPlusV} />
            <View style={styles.logoPlusH} />
          </View>
        </Animated.View>
        <Text style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 60, color: palette.text, textAlign: 'center' }}>تذكرة شفاء</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 13.5, color: palette.muted, textAlign: 'center' }}>
          رفيق يومك · مية وأذكار ومزاج
        </Text>
      </Animated.View>
      <Animated.Text numberOfLines={2} testID="launch-dedication" style={{ fontFamily: fonts.body, fontSize: 11.5, color: palette.faint, marginTop: space.xxl, opacity: fade, maxWidth: '85%', textAlign: 'center' }}>
        {recipientName ? `اتعمل بحب لـ${recipientName}` : 'اتعمل بحب'}
      </Animated.Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pager: { flex: 1 },
  content: { flex: 1 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 72 },
  topLeft: { position: 'absolute', top: space.xl + 12, left: space.lg, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  pillButton: {
    height: 34,
    minWidth: 34,
    paddingHorizontal: 9,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tabBarWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg + 2, paddingBottom: space.md + 6 },
  tabBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    height: 62,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
    paddingHorizontal: 4,
    shadowOpacity: 1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tabSlot: { flex: 1 },
  tabButton: { alignItems: 'center', justifyContent: 'center', paddingVertical: 5, borderRadius: 14, minHeight: 48 },
  launch: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 100, height: 100, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  logoPlusRow: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  logoPlusV: { position: 'absolute', width: 9, height: 28, borderRadius: 3, backgroundColor: '#C9587F' },
  logoPlusH: { position: 'absolute', width: 28, height: 9, borderRadius: 3, backgroundColor: '#C9587F' },
});
