import React, { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Ring } from '../components/Ring';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme-context';
import { fonts, radius, space } from '../theme';
import { DailyData, newClock, phaseMs } from '../daily';
import { today } from '../storage';

type Props = { daily: DailyData; change: (fn: (data: DailyData) => DailyData) => void };
const row = { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', gap: space.sm } as const;
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const dates = (base = new Date()) => Array.from({ length: 7 }, (_, i) => {
  const day = new Date(base); day.setDate(day.getDate() - i); return today(day);
});

export function ToolInput({ testID, value, change, label, limit, multiline = false }: {testID: string; value: string; change: (value: string) => void; label: string; limit: number; multiline?: boolean}) {
  const { colors } = useTheme();
  return <TextInput testID={testID} value={value} onChangeText={change} placeholder={label} accessibilityLabel={label} placeholderTextColor={colors.muted} maxLength={limit} multiline={multiline} underlineColorAndroid="transparent" style={{ color: colors.text, backgroundColor: colors.cardAlt, borderColor: colors.hairline, borderWidth: 1, borderRadius: radius.sm, fontFamily: fonts.body, minHeight: multiline ? 90 : 46, paddingHorizontal: space.md, paddingVertical: space.sm, textAlign: 'right', textAlignVertical: multiline ? 'top' : 'center' }} />;
}

export function Flashcards({ daily, change }: Props) {
  const [front, setFront] = useState(''), [back, setBack] = useState('');
  const [index, setIndex] = useState(0), [reveal, setReveal] = useState(false), [onlyReview, setOnlyReview] = useState(false), [addOpen, setAddOpen] = useState(false);
  const [topic, setTopic] = useState<string | null>(null);
  const pickTopic = (next: string | null) => { setTopic(next); setIndex(0); setReveal(false); };
  const topics = Array.from(new Set(daily.cards.map(c => c.topic).filter((t): t is string => !!t)));
  const deck = topic ? daily.cards.filter(c => c.topic === topic) : daily.cards;
  const cards = onlyReview ? deck.filter(c => c.revisit) : deck;
  const position = index % Math.max(1, cards.length);
  const card = cards[position];
  const next = (mark?: boolean) => {
    if (card && mark !== undefined) change(d => ({ ...d, cards: d.cards.map(c => c.id === card.id ? { ...c, revisit: mark } : c) }));
    setIndex(onlyReview && mark === false ? position : position + 1); setReveal(false);
  };
  return <>
    {topics.length ? <View style={row}>
      <Button testID="flash-topic-all" label={`الكل (${daily.cards.length})`} tone={!topic ? 'solid' : 'soft'} onPress={() => pickTopic(null)} />
      {topics.map(t => <Button key={t} testID={`flash-topic-${t}`} label={`${t} (${daily.cards.filter(c => c.topic === t).length})`} tone={topic === t ? 'solid' : 'soft'} onPress={() => pickTopic(t)} />)}
    </View> : null}
    <View style={row}>
      <Button label="كل الكروت" tone={!onlyReview ? 'solid' : 'soft'} onPress={() => {setOnlyReview(false);setIndex(0);setReveal(false);}} />
      <Button testID="flash-review" label={`للمراجعة (${daily.cards.filter(c=>c.revisit).length})`} tone={onlyReview ? 'solid' : 'soft'} onPress={() => {setOnlyReview(true);setIndex(0);setReveal(false);}} />
    </View>
    <Card>
      <Text variant="label">{card ? `كارت ${position+1} من ${cards.length}` : 'مفيش كروت محتاجة مراجعة'}</Text>
      {card ? <>
        {card.topic ? <Text variant="label" testID="flash-topic">{card.topic}</Text> : null}
        <Text testID="flash-question" variant="title">{card.front}</Text>
        {reveal ? <>
          <Text testID="flash-answer" variant="body">{card.back}</Text>
          <View style={row}><Button testID="flash-again" label="أراجع تاني" tone="soft" onPress={() => next(true)} /><Button testID="flash-known" label="عرفتها" onPress={() => next(false)} /></View>
        </> : <Button testID="flash-reveal" label="اظهري الإجابة" onPress={() => setReveal(true)} />}
        <Button label="الكارت اللي بعده" tone="soft" onPress={() => next()} />
      </> : null}
    </Card>
    {!addOpen ? <Button testID="flash-add-open" label="ضيفي كارت" tone="soft" onPress={() => setAddOpen(true)} /> : <Card>
      <ToolInput testID="flash-front" label="السؤال" value={front} change={setFront} limit={180} />
      <ToolInput testID="flash-back" label="الإجابة" value={back} change={setBack} limit={400} multiline />
      {daily.cards.length < 200 ? <Button testID="flash-add" label="احفظي الكارت" onPress={() => {
        if (!front.trim() || !back.trim()) return;
        const card = {id:id(),front:front.trim(),back:back.trim(),revisit:false};
        change(d => ({...d,cards:[...d.cards, card]}));
        setOnlyReview(false); setIndex(daily.cards.length); setReveal(false); setFront(''); setBack(''); setAddOpen(false);
      }} /> : <Text variant="caption">وصلتي لـ200 كارت.</Text>}
    </Card>}
  </>;
}

export function StudyTimer({ daily, change }: Props) {
  const {clock} = daily;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (clock.endsAt === null) return;
    const refresh = () => setNow(Date.now()); refresh();
    const handle = setInterval(refresh, 500); return () => clearInterval(handle);
  }, [clock.endsAt]);
  const left = Math.max(0, Math.min(phaseMs(clock.phase), clock.endsAt === null ? clock.remaining : clock.endsAt - now));
  const seconds = Math.ceil(left / 1000);
  const time = `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
  const active = clock.endsAt !== null;
  const week = dates().reduce((n,d)=>n+(daily.focusByDay[d]??0),0);
  return <>
    <Card>
      <Text variant="label" style={{textAlign:'center'}}>{clock.phase==='focus'?'وقت مذاكرة · 25 دقيقة':'وقت راحة · 5 دقايق'}</Text>
      <View style={{alignSelf:'center', alignItems:'center', justifyContent:'center'}}>
        <Ring value={left} total={phaseMs(clock.phase)} size={145} hideValue />
        <Text testID="study-time" style={{position:'absolute',fontFamily:fonts.display,fontSize:38,lineHeight:58,textAlign:'center'}}>{time}</Text>
      </View>
      <Button testID="study-toggle" label={active ? 'وقّفي مؤقتا' : left < phaseMs(clock.phase) ? 'كمّلي' : 'ابدئي'} onPress={() => change(d => ({ ...d, clock: d.clock.phase !== clock.phase ? d.clock : active ? { ...d.clock, remaining: Math.max(0, Math.min(phaseMs(clock.phase), (d.clock.endsAt ?? 0) - Date.now())), endsAt: null } : { ...d.clock, endsAt: Date.now() + d.clock.remaining } }))} />
      <View style={row}>
        <Button label="ابدئي من الأول" tone="soft" onPress={() => change(d => ({ ...d, clock: newClock(d.clock.phase) }))} />
        <Button label={clock.phase==='focus'?'روحي للراحة':'ارجعي للمذاكرة'} tone="soft" onPress={() => change(d => ({ ...d, clock: newClock(d.clock.phase==='focus'?'break':'focus') }))} />
      </View>
    </Card>
    <Card><Text variant="title">المذاكرة بالأرقام</Text><Text variant="body">جلسات النهاردة: {daily.focusByDay[today()]??0} · آخر ٧ أيام: {week}</Text><Text variant="caption">الوقت بيكمل لو قفلتي الشاشة. مش هيطلع تنبيه لو التطبيق مقفول.</Text></Card>
  </>;
}

export function Vitamins({ daily, change }: Props) {
  const [label, setLabel] = useState('');
  const [archive, setArchive] = useState(false);
  const { colors } = useTheme();
  const days = dates();
  return <>
    <Card><Text variant="caption">سجل شخصي بس. ضيفي اللي بتاخديه بالفعل، من غير اقتراح جرعات أو مواعيد.</Text>
      <ToolInput testID="vitamin-label" label="اسم الفيتامين" value={label} change={setLabel} limit={48} />
      {daily.vitamins.length < 30 ? <Button testID="vitamin-add" label="ضيفي للسجل" onPress={() => {
        if (!label.trim()) return;
        const entry={id:id(),label:label.trim(),checked:[]};
        change(d => ({...d,vitamins:[...d.vitamins,entry]}));setLabel('');
      }} /> : <Text variant="caption">وصلتي لـ30 عنصر.</Text>}
    </Card>
    {(daily.vitamins.length === 0) ? <Card><Text variant="label">لسه مفيش فيتامينات في السجل</Text></Card> : <>
      <Button testID="vitamin-history" label={archive?'اخفي آخر ٧ أيام':'شوفي آخر ٧ أيام'} tone="soft" onPress={() => setArchive(!archive)} />
      {daily.vitamins.map(v => {
        const done=v.checked.includes(days[0]);
        return <Card key={v.id}>
          <Text variant="title">{v.label}</Text>
          <Button testID={`vitamin-check-${v.id}`} label={done?'اتسجّل النهاردة ✓ · تراجع':'علّمي إنك أخدتيه'} tone={done?'soft':'solid'} onPress={() => {
            const day=today();
            change(d=>({...d,vitamins:d.vitamins.map(x=>x.id===v.id?{...x,checked:x.checked.includes(day)?x.checked.filter(t=>t!==day):[...x.checked,day]}:x)}));
          }} />
          {archive ? <View style={row}>{days.map(day=><View key={day} style={{flex:1,minWidth:31,alignItems:'center',paddingVertical:space.xs,borderRadius:radius.sm,backgroundColor:v.checked.includes(day)?colors.accentSoft:colors.cardAlt}}><Text variant="caption" style={{textAlign:'center'}}>{day.slice(8)}</Text><Text variant="label" style={{textAlign:'center'}}>{v.checked.includes(day)?'✓':'·'}</Text></View>)}</View> : null}
        </Card>;
      })}
    </>}
  </>;
}
