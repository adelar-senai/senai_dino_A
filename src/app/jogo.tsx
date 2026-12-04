import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

// ---------- Variáveis globais ----------
const INIMIGO_W = 100;
const INIMIGO_RIGHT = -10;
const ESPACO_ENTRE = INIMIGO_W + 20; // distância entre o alien 1 e o alien 2

// Ajustes de jogabilidade (mexe aqui pra balancear)
const PULO_ALTURA = -240;
const PULO_SUBIDA_MS = 250;
const PULO_DESCIDA_MS = 600;
const INIMIGO_ESPERA_MS = 100;
const INIMIGO_DURACAO_MIN = 1500;
const INIMIGO_DURACAO_VAR = 1500;
const CHANCE_DE_DOIS = 0.5; // 0.5 = 50% de vir 2 aliens

export default function Jogo() {
  const { width } = useWindowDimensions();
  const inimigoXInicial = width - INIMIGO_RIGHT - INIMIGO_W;
  const inimigoPos = useRef({ x: inimigoXInicial, y: 350 });

  const xInicialRef = useRef(inimigoXInicial);
  xInicialRef.current = inimigoXInicial;

  const [montado, setMontado] = useState(false);

  // ---------- Estados e refs ----------
  const pulo = useRef(new Animated.Value(0)).current;
  const inimigo = useRef(new Animated.Value(0)).current;
  const pulando = useRef(false);
  const gameOverRef = useRef(false);
  const timeoutInimigo = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);

  

  const [quantidade, setQuantidade] = useState(1);
  const quantidadeRef = useRef(1); 

  const cartmanPos = useRef({ x: 70, y: 350 });

  // ---------- Montagem ----------
  useEffect(() => {
    inimigoPos.current.x = xInicialRef.current;
    setMontado(true);
  }, []);

  // ---------- Listeners ----------
  useEffect(() => {
    const idPulo = pulo.addListener(({ value }) => {
      cartmanPos.current.y = 350 + value;
      verificarColisao();
    });

    const idInimigo = inimigo.addListener(({ value }) => {
      inimigoPos.current.x = xInicialRef.current + value;
      verificarColisao();
    });

    moverInimigo();

    return () => {
      pulo.removeListener(idPulo);
      inimigo.removeListener(idInimigo);
      inimigo.stopAnimation();
      if (timeoutInimigo.current) clearTimeout(timeoutInimigo.current);
    };
  }, []);

  // ---------- Mover inimigo ----------
  function moverInimigo() {
    inimigo.setValue(0);

    
    const q = Math.random() < CHANCE_DE_DOIS ? 2 : 1;
    quantidadeRef.current = q;
    setQuantidade(q);

    const duracao = INIMIGO_DURACAO_MIN + Math.random() * INIMIGO_DURACAO_VAR;

    timeoutInimigo.current = setTimeout(() => {
      Animated.timing(inimigo, {
        // NOVO: soma ESPACO_ENTRE pra o 2º alien também sair da tela
        toValue: -(xInicialRef.current + INIMIGO_W + ESPACO_ENTRE),
        duration: duracao,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setScore((s) => s + 1);
          moverInimigo();
        }
      });
    }, INIMIGO_ESPERA_MS + Math.random() * 500);
  }

  // ---------- HitBox ----------
  function verificarColisao() {
    if (gameOverRef.current) return;

    
    const xs = [inimigoPos.current.x];
    if (quantidadeRef.current === 2) {
      xs.push(inimigoPos.current.x + ESPACO_ENTRE);
    }

    const bateu = xs.some(
      (ax) =>
        cartmanPos.current.x < ax + INIMIGO_W &&
        cartmanPos.current.x + 80 > ax &&
        cartmanPos.current.y < inimigoPos.current.y + 80 &&
        cartmanPos.current.y + 80 > inimigoPos.current.y
    );

    if (bateu) {
      gameOverRef.current = true;
      inimigo.stopAnimation();
      pulo.stopAnimation();
      if (timeoutInimigo.current) clearTimeout(timeoutInimigo.current);
      setGameOver(true);
    }
  }

  // ---------- Reiniciar ----------
  function reiniciar() {
    if (timeoutInimigo.current) clearTimeout(timeoutInimigo.current);
    inimigo.stopAnimation();
    pulo.stopAnimation();
    inimigo.setValue(0);
    pulo.setValue(0);
    pulando.current = false;
    gameOverRef.current = false;
    setScore(0);
    setGameOver(false);
    moverInimigo();
  }

  // ---------- Pulo ----------
  function pular() {
    if (pulando.current || gameOverRef.current) return;
    pulando.current = true;

    Animated.sequence([
      Animated.timing(pulo, {
        toValue: PULO_ALTURA,
        duration: PULO_SUBIDA_MS,
        useNativeDriver: true,
      }),
      Animated.timing(pulo, {
        toValue: 0,
        duration: PULO_DESCIDA_MS,
        useNativeDriver: true,
      }),
    ]).start(() => {
      pulando.current = false;
    });
  }

  if (!montado) return null;

  return (
    <ImageBackground
      source={require('@/assets/images/jogo_png/background_casa.png')}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <Pressable style={{ flex: 1 }} onPress={pular}>
        {/* Score */}
        <Text
          style={{
            position: 'absolute',
            top: 50,
            left: 20,
            fontSize: 24,
            fontWeight: 'bold',
          }}
        >
          SCORE: {score}
        </Text>

        {/* Cartman */}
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

        {/* Alien 1 (sempre aparece) */}
        <Animated.Image
          source={require('@/assets/images/jogo_png/alien.png')}
          style={{
            width: INIMIGO_W,
            height: 100,
            position: 'absolute',
            top: 350,
            left: inimigoXInicial,
            transform: [{ translateX: inimigo }],
          }}
        />

        {/* Alien 2 (só aparece quando o sorteio deu 2) */}
        {quantidade === 2 && (
          <Animated.Image
            source={require('@/assets/images/jogo_png/alien.png')}
            style={{
              width: INIMIGO_W,
              height: 100,
              position: 'absolute',
              top: 350,
              left: inimigoXInicial + ESPACO_ENTRE,
              transform: [{ translateX: inimigo }],
            }}
          />
        )}

        {/* Tela de Game Over */}
        {gameOver && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
            <Image
              source={require('@/assets/images/jogo_png/tela-de-morte.png')}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
            <Pressable
              onPress={reiniciar}
              style={{
                position: 'absolute',
                bottom: 80,
                alignSelf: 'center',
                padding: 14,
              }}
            >
              <Text style={{ fontWeight: 'bold', fontSize: 40 }}>Play Again</Text>
            </Pressable>
          </View>
        )}
      </Pressable>
    </ImageBackground>
  );
}