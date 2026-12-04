import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

// ---------- Variáveis globais ----------
const INIMIGO_W = 100;
const INIMIGO_RIGHT = -10;
const ESPACO_ENTRE = INIMIGO_W + 20; // distância entre o alien 1 e o alien 2

// Ajustes de jogabilidade
const PULO_ALTURA = -240;
const PULO_SUBIDA_MS = 250;
const PULO_DESCIDA_MS = 600;
const INIMIGO_ESPERA_MS = 100;
const INIMIGO_DURACAO_MIN = 1500;
const INIMIGO_DURACAO_VAR = 1500;
const CHANCE_DE_DOIS = 0.5; // 0.5 = 50% de vir 2 aliens

// Fundo
const FUNDO_DURACAO_MS = 6000; // tempo para o fundo andar uma tela inteira
const FUNDO_ESPELHAR = true;

// Balanço do Cartman
const BALANCO_GRAUS = 6; // inclinação máxima para cada lado
const BALANCO_PULINHO = 6; // altura do "passo" em px
const BALANCO_MS = 180; // tempo de cada meio passo

export default function Jogo() {
  const { width } = useWindowDimensions();
  const inimigoXInicial = width - INIMIGO_RIGHT - INIMIGO_W;
  const inimigoPos = useRef({ x: inimigoXInicial, y: 350 });

  const xInicialRef = useRef(inimigoXInicial);
  xInicialRef.current = inimigoXInicial;

  // Largura real da área do jogo (medida via onLayout)
  const [areaW, setAreaW] = useState(width);
  const areaWRef = useRef(width);

  // Só desenha o jogo depois de montar no cliente
  const [montado, setMontado] = useState(false);

  // ---------- Estados e refs ----------
  const pulo = useRef(new Animated.Value(0)).current;
  const inimigo = useRef(new Animated.Value(0)).current;
  const fundo = useRef(new Animated.Value(0)).current;
  const balanco = useRef(new Animated.Value(0)).current;
  const pulando = useRef(false);
  const gameOverRef = useRef(false);
  const fundoRodando = useRef(false);
  const balancando = useRef(false);
  const timeoutInimigo = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);

  const [quantidade, setQuantidade] = useState(1);
  const quantidadeRef = useRef(1);

  const cartmanPos = useRef({ x: 70, y: 350 });

  // Balanço: -1 = inclinado pra esquerda, 1 = pra direita, 0 = reto
  const cartmanRotacao = balanco.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${BALANCO_GRAUS}deg`, `${BALANCO_GRAUS}deg`],
  });
  // Sobe no meio do passo e desce nas pontas
  const cartmanPassinho = balanco.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0, -BALANCO_PULINHO, 0],
  });

  // ---------- Montagem ----------
  useEffect(() => {
    inimigoPos.current.x = xInicialRef.current;
    setMontado(true);
  }, []);

  // ---------- Fundo e balanço (começam quando o jogo aparece) ----------
  useEffect(() => {
    if (!montado) return;
    moverFundo();
    iniciarBalanco();
    return () => {
      fundoRodando.current = false;
      balancando.current = false;
      fundo.stopAnimation();
      balanco.stopAnimation();
    };
  }, [montado]);

  // ---------- Fundo infinito ----------
  function moverFundo() {
    fundoRodando.current = true;
    fundo.setValue(0);

    const distancia = FUNDO_ESPELHAR ? areaWRef.current * 2 : areaWRef.current;
    const duracao = FUNDO_DURACAO_MS * (FUNDO_ESPELHAR ? 2 : 1);

    Animated.timing(fundo, {
      toValue: -distancia,
      duration: duracao,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && fundoRodando.current) moverFundo();
    });
  }

  function pararFundo() {
    fundoRodando.current = false;
    fundo.stopAnimation();
  }

  // ---------- Balanço do Cartman ----------
  function iniciarBalanco() {
    balancando.current = true;
    balanco.stopAnimation();
    balanco.setValue(0);
    passoBalanco(1, BALANCO_MS);
  }

  function passoBalanco(destino: number, ms: number) {
    Animated.timing(balanco, {
      toValue: destino,
      duration: ms,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && balancando.current) passoBalanco(-destino, BALANCO_MS * 2);
    });
  }

  function pararBalanco() {
    balancando.current = false;
    balanco.stopAnimation();
    balanco.setValue(0);
  }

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

    // sorteia se vem 1 ou 2 aliens nessa passada
    const q = Math.random() < CHANCE_DE_DOIS ? 2 : 1;
    quantidadeRef.current = q;
    setQuantidade(q);

    const duracao = INIMIGO_DURACAO_MIN + Math.random() * INIMIGO_DURACAO_VAR;

    timeoutInimigo.current = setTimeout(() => {
      Animated.timing(inimigo, {
        // soma ESPACO_ENTRE pra o 2º alien também sair da tela
        toValue: -(xInicialRef.current + INIMIGO_W + ESPACO_ENTRE),
        duration: duracao,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setScore((s) => s + 1); // inimigo passou = +1 ponto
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
      pararFundo(); // fundo para junto com o jogo
      pararBalanco(); // Cartman para de balançar
      if (timeoutInimigo.current) clearTimeout(timeoutInimigo.current);
      setGameOver(true);
    }
  }

  // ---------- Reiniciar ----------
  function reiniciar() {
    if (timeoutInimigo.current) clearTimeout(timeoutInimigo.current);
    inimigo.stopAnimation();
    pulo.stopAnimation();
    pararFundo();
    pararBalanco();
    inimigo.setValue(0);
    pulo.setValue(0);
    pulando.current = false;
    gameOverRef.current = false;
    setScore(0);
    setGameOver(false);
    moverInimigo();
    moverFundo();
    iniciarBalanco();
  }

  // ---------- Pulo ----------
  function pular() {
    if (pulando.current || gameOverRef.current) return;
    pulando.current = true;
    pararBalanco(); // no ar ele não balança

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
      if (!gameOverRef.current) iniciarBalanco();
    });
  }

  if (!montado) return null;

  // Cópias do fundo
  const copiasFundo = [0, 1, 2];

  return (
    <View
      style={{ flex: 1, overflow: 'hidden' }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        areaWRef.current = w;
        setAreaW(w);
      }}
    >
      {/* Fundo em movimento infinito */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: areaW * 3,
          flexDirection: 'row',
          transform: [{ translateX: fundo }],
        }}
      >
        {copiasFundo.map((i) => (
          <Image
            key={i}
            source={require('@/assets/images/jogo_png/background_casa.png')}
            style={{
              width: areaW,
              height: '100%',
              transform: [{ scaleX: FUNDO_ESPELHAR && i % 2 === 1 ? -1 : 1 }],
            }}
            contentFit="cover"
          />
        ))}
      </Animated.View>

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
            transform: [
              { translateY: pulo },
              { translateY: cartmanPassinho },
              { rotate: cartmanRotacao },
            ],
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
    </View>
  );
}