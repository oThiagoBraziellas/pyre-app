import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { Button, Muted, Txt, Wordmark } from '@/ui/components';
import { PyreFace } from '@/ui/mascot';
import { colors } from '@/ui/theme';

export default function Welcome() {
  const {width,height}=useWindowDimensions();
  const {top,bottom}=useSafeAreaInsets();
  const auth=useStore(s=>!!s.auth);
  if(auth) return <Redirect href="/"/>;
  return <ScrollView style={{backgroundColor:colors.bg}} contentContainerStyle={{flexGrow:1,paddingTop:top+28,paddingBottom:bottom+20,paddingHorizontal:24,maxWidth:480,width:'100%',alignSelf:'center'}}>
    <Wordmark/>
    <View style={{flex:1,justifyContent:'center',alignItems:'center',paddingVertical:24}}>
      <PyreFace mood="feliz" size={Math.min(275,width*.64,height*.33)}/>
    </View>
    <Txt accessibilityRole="header" size={width<360?36:44} weight="bold" style={{letterSpacing:-1.5}}>Seu dia, no seu ritmo.</Txt>
    <Muted size={16} style={{marginTop:12,marginBottom:28}}>Organize treinos, refeições, sono e estudos em um só lugar.</Muted>
    <Button title="Entrar" onPress={()=>router.push('/login')}/>
    <Button title="Criar conta" variant="outline" plain onPress={()=>router.push({pathname:'/login',params:{mode:'criar'}})}/>
  </ScrollView>;
}
