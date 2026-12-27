import { Redirect } from 'expo-router';

/** Endereço antigo: links e avisos salvos continuam abrindo o plano do dia. */
export default function Inicio() { return <Redirect href="/hoje" />; }
