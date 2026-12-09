import { useCallback, useState, useRef } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { getWorkout, deleteWorkout } from '../storage/workoutStorage';
import type { Workout } from '../types/workout';

export default function WorkoutDetail() {
  const router = useRouter();
  const { workoutId } = useLocalSearchParams<{workoutId?: string}>();
  const [workout, setWorkout] = useState<Workout>();
  const [message, setMessage] = useState('Loading workout...');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setWorkout(undefined); setMessage('Loading workout...'); setConfirm(false);
    getWorkout(workoutId ?? '').then(w => { if(active) {setWorkout(w); setMessage(w ? '' : 'Workout not found.');} }).catch(() => {if(active) setMessage('Unable to load workout.');});
    return () => {active = false;};
  }, [workoutId]));
  async function remove() {
    if (!workout || lock.current) return;
    lock.current = true; setBusy(true);
    try { await deleteWorkout(workout.id); router.replace('/history'); }
    catch {setMessage('Unable to delete workout. Try again.');}
    finally {lock.current = false; setBusy(false);}
  }
  return <SafeAreaView style={s.page}><ScrollView contentContainerStyle={{padding:20,gap:14}}>
    <Pressable disabled={busy} onPress={() => router.canGoBack()?router.back():router.replace('/history')}><Text style={s.link}>‹ History</Text></Pressable>
    {!!message && <Text style={s.muted}>{message}</Text>}
    {workout && <>
      <Text style={s.title}>{workout.name}</Text>
      <Text style={s.muted}>{new Date(workout.startedAt).toLocaleString()}</Text>
      <Text style={s.muted}>Duration: {workout.finishedAt ? Math.max(0,Math.round((Date.parse(workout.finishedAt)-Date.parse(workout.startedAt))/60000))+' min' : '—'}</Text>
      <Pressable disabled={busy} style={s.button} onPress={()=>router.push({pathname:'/edit-workout',params:{workoutId:workout.id}})}><Text style={s.dark}>Edit workout</Text></Pressable>
      {workout.exercises.map(e=><View key={e.id} style={s.card}><Text style={s.link}>{e.exercise.name}</Text>{e.sets.filter(x=>x.completed).map((x,i)=><Text key={x.id} style={s.white}>Set {i+1}: {x.weight} kg × {x.reps} reps</Text>)}</View>)}
      {confirm ? <View style={s.card}><Text style={s.white}>Permanently delete this workout? This cannot be undone.</Text><Pressable disabled={busy} onPress={remove}><Text style={s.red}>{busy?'Deleting...':'Confirm deletion'}</Text></Pressable><Pressable disabled={busy} onPress={()=>setConfirm(false)}><Text style={s.link}>Cancel</Text></Pressable></View> : <Pressable onPress={()=>setConfirm(true)}><Text style={s.red}>Delete workout</Text></Pressable>}
    </>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#121212'},title:{color:'white',fontSize:30,fontWeight:'bold'},muted:{color:'#aaa'},link:{color:'#B8F36B',fontSize:16,fontWeight:'600'},white:{color:'white',paddingVertical:5},red:{color:'#FF7777',padding:12},card:{backgroundColor:'#222222',padding:16,borderRadius:12,gap:8},button:{backgroundColor:'#B8F36B',padding:14,borderRadius:10,alignItems:'center'},dark:{color:'#121212',fontWeight:'bold'}});
