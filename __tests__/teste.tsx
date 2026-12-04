import { Animated, Dimensions } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import Jogo from '../app/jogo';

jest.mock('expo-image', () => ({ Image: 'Image' }));

const { width: LARGURA } = Dimensions.get('window');

// Captura os listeners registrados nos Animated.Value para simular posições
// sem depender da animação nativa. Ordem: [0] = pulo, [1] = inimigo.
let listeners: Array<(v: { value: number }) => void> = [];

function emitir(indice: number, value: number) {
  act(() => {
    listeners[indice]({ value });
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Math, 'random').mockReturnValue(0);
  listeners = [];
  jest
    .spyOn(Animated.Value.prototype, 'addListener')
    .mockImplementation((cb: any) => {
      listeners.push(cb);
      return String(listeners.length);
    });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Jogo', () => {
  it('começa com o score e sem a tela de game over', () => {
    const { getByText, queryByText } = render(<Jogo />);

    expect(getByText('SCORE: 0')).toBeTruthy();
    expect(queryByText('Play Again')).toBeNull();
  });

  it('pula ao tocar na tela', () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    const { getByText } = render(<Jogo />);

    fireEvent.press(getByText('SCORE: 0'));

    expect(sequence).toHaveBeenCalledTimes(1);
  });

  it('não pula de novo enquanto já está no ar', () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    const { getByText } = render(<Jogo />);

    fireEvent.press(getByText('SCORE: 0'));
    fireEvent.press(getByText('SCORE: 0'));

    expect(sequence).toHaveBeenCalledTimes(1);
  });

  it('não dá game over com o inimigo longe do Cartman', () => {
    const { queryByText } = render(<Jogo />);

    emitir(1, -200); // inimigo ainda longe

    expect(queryByText('Play Again')).toBeNull();
  });

  it('dá game over quando o inimigo encosta no Cartman no chão', () => {
    const { getByText } = render(<Jogo />);

    emitir(1, 70 - LARGURA); // inimigo exatamente na posição X do Cartman

    expect(getByText('Play Again')).toBeTruthy();
  });

  it('não dá game over se o Cartman estiver pulando por cima do inimigo', () => {
    const { queryByText } = render(<Jogo />);

    emitir(0, -240); // topo do pulo
    emitir(1, 70 - LARGURA); // inimigo passa por baixo

    expect(queryByText('Play Again')).toBeNull();
  });

  it('bloqueia o pulo durante o game over', () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    const { getByText } = render(<Jogo />);

    emitir(1, 70 - LARGURA);
    fireEvent.press(getByText('SCORE: 0'));

    expect(sequence).not.toHaveBeenCalled();
  });

  it('reinicia o jogo ao tocar em Play Again', () => {
    const { getByText, queryByText } = render(<Jogo />);

    emitir(1, 70 - LARGURA);
    expect(getByText('Play Again')).toBeTruthy();

    fireEvent.press(getByText('Play Again'));

    expect(queryByText('Play Again')).toBeNull();
  });

  it('limpa o timer do inimigo ao desmontar', () => {
    const clear = jest.spyOn(global, 'clearTimeout');
    const { unmount } = render(<Jogo />);

    unmount();

    expect(clear).toHaveBeenCalled();
  });
});