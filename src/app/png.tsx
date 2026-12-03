import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  ImageBackground,
  Pressable,
  Text,
  View,
} from 'react-native';
const { width } = Dimensions.get('window');


const { width: LARGURA_TELA } = Dimensions.get('window');
const INIMIGO_W = 100;
const INIMIGO_RIGHT = 70;
const INIMIGO_X_INICIAL = LARGURA_TELA - INIMIGO_RIGHT - INIMIGO_W;


export default function Jogo() {
  const pulo = useRef(new Animated.Value(0)).current;
  const pulando = useRef(false);
  const inimigo = useRef(new Animated.Value(0)).current;
  const cartmanPos = useRef({ x: 70, y: 350 });
  const [gameOver, setGameOver] = useState(false)
  const inimigoPos = useRef({ x: INIMIGO_X_INICIAL, y: 350 });
  function verificarColisao() {
    const bateu =

      cartmanPos.current.x < inimigoPos.current.x + INIMIGO_W &&
      cartmanPos.current.x + 80 > inimigoPos.current.x &&
      cartmanPos.current.y < inimigoPos.current.y + 80 &&
      cartmanPos.current.y + 80 > inimigoPos.current.y;

    if (bateu) {
      inimigo.stopAnimation();
      setGameOver(true);


    }
    {/* Reinicializador */ }
  }
  function moverInimigo() {
    inimigo.setValue(0);

    Animated.timing(inimigo, {
      toValue: -(INIMIGO_X_INICIAL + INIMIGO_W),
      duration: 1500 + Math.random() * 1500,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        moverInimigo();

      }
    });
  }

  useEffect(() => {
    const idPulo = pulo.addListener(({ value }) => {
      cartmanPos.current.y = 350 + value;
      verificarColisao()
    });

    const idInimigo = inimigo.addListener(({ value }) => {
      inimigoPos.current.x = INIMIGO_X_INICIAL + value;
      verificarColisao()

    });
    moverInimigo();
    return () => inimigo.stopAnimation();
  }, []);

  function pular() {
    if (pulando.current) {
      return;

    }
    pulando.current = true;

    Animated.sequence([
      Animated.timing(pulo, { toValue: -240, duration: 250, useNativeDriver: true }),
      Animated.timing(pulo, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start(() => {
      pulando.current = false;
    });
  }

  return (
    <ImageBackground
      source={require('@/assets/images/jogo_png/background_casa.png')}
      style={{ width: 1670, height: 900 }}
      resizeMode="cover"
    >
      <Pressable style={{ flex: 1 }} onPress={pular}>

        {/* Score */}
        <Text style={{ position: 'absolute', top: 50, left: 20, fontSize: 24, fontWeight: 'bold' }}>
          SCORE: 0
        </Text>

        {/* Chão */}
        <View
          style={{
            position: 'absolute',
            top: 450,
            left: 0,
            right: 0,
            height: 2,
            backgroundColor: 'black',
          }}
        />

        {/* Personagem */}
        <Animated.Image
          source={require('@/assets/images/jogo_png/Cartman.png')}
          style={{
            width: 100,
            height: 100,
            position: 'absolute',
            top: 350,
            left: 70,
            transform: [{ translateY: pulo }],
          }}
        />

        {/* Inimigo */}
        <Animated.Image
          source={require('@/assets/images/jogo_png/alien.png')}
          style={{
            width: 100,
            height: 100,
            position: 'absolute',
            top: 350,
            right: -30,
            transform: [{ translateX: inimigo }],
          }}
        />
      </Pressable>
    </ImageBackground>
  );
}