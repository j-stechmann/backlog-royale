import { expect, test } from 'vitest';
import { getTheme } from './theme';
import { ABSTAIN_VALUE } from '../constants';

const classesOf = (s: string) => new Set(s.split(/\s+/).filter(Boolean));

const expectTheme = (
  theme: ReturnType<typeof getTheme>,
  expected: Record<keyof ReturnType<typeof getTheme>, string[]>,
) => {
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    expect(classesOf(theme[key])).toEqual(new Set(expected[key]));
  }
};

test('getTheme returns correct theme for "?"', () => {
  expectTheme(getTheme('?'), {
    text: ['text-gray-400'],
    svgBg: ['fill-gray-50', 'dark:fill-gray-800'],
    svgBorder: ['stroke-gray-200', 'dark:stroke-gray-700'],
    svgHoverBorder: ['group-hover:stroke-gray-400', 'dark:group-hover:stroke-gray-500'],
    ring: ['ring-gray-400/20'],
    shadow: ['shadow-gray-200', 'dark:shadow-gray-950'],
  });
});

test('getTheme returns the gray theme for the abstain value', () => {
  expectTheme(getTheme(ABSTAIN_VALUE), {
    text: ['text-gray-400'],
    svgBg: ['fill-gray-50', 'dark:fill-gray-800'],
    svgBorder: ['stroke-gray-200', 'dark:stroke-gray-700'],
    svgHoverBorder: ['group-hover:stroke-gray-400', 'dark:group-hover:stroke-gray-500'],
    ring: ['ring-gray-400/20'],
    shadow: ['shadow-gray-200', 'dark:shadow-gray-950'],
  });
});

test('getTheme returns correct theme for small numbers', () => {
  expectTheme(getTheme('3'), {
    text: ['text-emerald-600', 'dark:text-emerald-400'],
    svgBg: ['fill-emerald-50', 'dark:fill-emerald-900'],
    svgBorder: ['stroke-emerald-200', 'dark:stroke-emerald-700'],
    svgHoverBorder: ['group-hover:stroke-emerald-400', 'dark:group-hover:stroke-emerald-500'],
    ring: ['ring-emerald-600/20', 'dark:ring-emerald-400/30'],
    shadow: ['shadow-emerald-200', 'dark:shadow-emerald-950'],
  });
});

test('getTheme returns correct theme for medium numbers', () => {
  expectTheme(getTheme('8'), {
    text: ['text-blue-600', 'dark:text-blue-400'],
    svgBg: ['fill-blue-50', 'dark:fill-blue-900'],
    svgBorder: ['stroke-blue-200', 'dark:stroke-blue-700'],
    svgHoverBorder: ['group-hover:stroke-blue-400', 'dark:group-hover:stroke-blue-500'],
    ring: ['ring-blue-600/20', 'dark:ring-blue-400/30'],
    shadow: ['shadow-blue-200', 'dark:shadow-blue-950'],
  });
});

test('getTheme returns correct theme for large numbers', () => {
  expectTheme(getTheme('13'), {
    text: ['text-rose-600', 'dark:text-rose-400'],
    svgBg: ['fill-rose-50', 'dark:fill-rose-900'],
    svgBorder: ['stroke-rose-200', 'dark:stroke-rose-700'],
    svgHoverBorder: ['group-hover:stroke-rose-400', 'dark:group-hover:stroke-rose-500'],
    ring: ['ring-rose-600/20', 'dark:ring-rose-400/30'],
    shadow: ['shadow-rose-200', 'dark:shadow-rose-950'],
  });
});

test('getTheme returns fallback for undefined', () => {
  expectTheme(getTheme(undefined), {
    text: ['text-gray-400'],
    svgBg: ['fill-gray-50', 'dark:fill-gray-800'],
    svgBorder: ['stroke-gray-200', 'dark:stroke-gray-700'],
    svgHoverBorder: ['group-hover:stroke-gray-400', 'dark:group-hover:stroke-gray-500'],
    ring: ['ring-gray-400/20'],
    shadow: ['shadow-gray-200', 'dark:shadow-gray-950'],
  });
});

test('getTheme returns fallback theme for out-of-range values', () => {
  expectTheme(getTheme('99'), {
    text: ['text-gray-600', 'dark:text-gray-300'],
    svgBg: ['fill-gray-50', 'dark:fill-gray-800'],
    svgBorder: ['stroke-gray-600', 'dark:stroke-gray-500'],
    svgHoverBorder: ['group-hover:stroke-gray-400', 'dark:group-hover:stroke-gray-400'],
    ring: ['ring-gray-600/20'],
    shadow: ['shadow-gray-200', 'dark:shadow-gray-950'],
  });
});
