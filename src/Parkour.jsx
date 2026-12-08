import React, { useEffect, useReducer, useState } from 'react';
import { Inventory, Item, Line, Scoreboard } from '@graaly/react';
import { config, Location, tasks, worlds } from 'graaly';
import {
  initial,
  transition,
  marks,
  coursePoints,
  blockPosition,
  sameBlock,
} from './run.mjs';

const seconds = (ms) => (ms / 1000).toFixed(2) + ' с';

export function Parkour({ player, course, recordKey }) {
  const [run, dispatch] = useReducer(transition, initial);
  const [previous, setPrevious] = useState(() => config.get(recordKey, 0));

  useEffect(() => {
    if (run.phase !== 'moving') return;

    const [x, y, z] = course[run.destination];
    const world = worlds.get(course.world);

    if (world && player.teleport(Location(world, x + 0.5, y, z + 0.5))) {
      player.fallDistance = 0;

      dispatch({ type: 'arrived' });
    } else {
      player.sendMessage('Телепортация недоступна. Забег отменён.');

      dispatch({ type: 'abort' });
    }
  }, [run.phase, run.destination, course, player]);

  useEffect(() => {
    if (!['ready', 'running'].includes(run.phase)) return;

    const floor = Math.min(...coursePoints.map((key) => course[key][1])) - 2;
    const handle = tasks.repeat(1, 1, () => {
      const loc = player.location;
      if (String(loc.world.name) !== course.world) {
        dispatch({ type: 'abort' });
        return;
      }

      const pos = blockPosition(loc);
      const mark =
        player.onGround && marks.find((key) => sameBlock(course[key], pos));

      dispatch({
        type: 'sample',
        mark,
        fallen: loc.y < floor,
        now: Date.now(),
      });
    });

    return () => tasks.cancel(handle);
  }, [run.phase, player, course]);

  useEffect(() => {
    if (run.phase === 'finished' && (!previous || run.elapsed < previous)) {
      config.set(recordKey, run.elapsed);
      config.save();
    }
  }, [run.phase, run.elapsed, previous, recordKey]);

  if (run.phase === 'menu' || run.phase === 'finished') {
    const finished = run.phase === 'finished';
    const lore = previous
      ? ['Личный рекорд: ' + seconds(previous)]
      : ['Первый забег'];

    if (finished && previous)
      lore.push(
        'Разница: ' +
          (run.elapsed >= previous ? '+' : '') +
          seconds(run.elapsed - previous),
      );

    return (
      <Inventory
        rows={1}
        title={finished ? 'Финиш! ' + seconds(run.elapsed) : 'Паркур на время'}
      >
        <Item
          slot={4}
          material="FEATHER"
          name={finished ? 'Ещё раз' : 'На старт'}
          lore={lore}
          onClick={() => {
            setPrevious(config.get(recordKey, 0));

            dispatch({ type: 'enter' });
          }}
        />
      </Inventory>
    );
  }

  return (
    <Scoreboard title="Паркур">
      <Line id="time">
        {run.phase === 'ready' ? 'Встаньте на старт' : seconds(run.elapsed)}
      </Line>
      <Line id="checkpoint">Чекпоинты: {run.checkpoint}/2</Line>
    </Scoreboard>
  );
}
