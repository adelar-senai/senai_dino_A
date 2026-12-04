import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

export default function Pontacao() {
  const [pontuacao, setPontuacao] = useState(0);
  const [velocidade, setVelocidade] = useState(300);

  useEffect(() => {
    const intervaloPontuacao = setInterval(() => {
      setPontuacao((valorAtual) => valorAtual + 1);
    }, 100);

    const intervaloVelocidade = setInterval(() => {
      setVelocidade((valorAtual) => Math.min(valorAtual + 1, 700));
    }, 100);

    return () => {
      clearInterval(intervaloPontuacao);
      clearInterval(intervaloVelocidade);
    };
  }, []);

  const tempoDoPixel =
    velocidade > 0 ? 1000 / velocidade : 0;

  return (
    <View>
      <Text>Pontuação: {pontuacao}</Text>
      <Text>Velocidade: {velocidade} px/s</Text>
      <Text>
        Tempo de 1 pixel: {tempoDoPixel.toFixed(2)} ms
      </Text>
    </View>
  );
}
