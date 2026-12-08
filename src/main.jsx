import React from 'react';
import { createRoot } from '@graaly/react';
import { commands, config, events, players, PlayerQuitEvent } from 'graaly';
import { Parkour } from './Parkour.jsx';
import { coursePoints, blockPosition, sameBlock } from './run.mjs';

const roots = new Map();

function closePlayerSession(id) {
  roots.get(id)?.unmount();
  roots.delete(id);
}

commands.on('parkour', (ctx) => {
  const player = ctx.sender;
  if (!players.isPlayer(player)) {
    ctx.reply('Команда доступна в игре.');
    return true;
  }

  const id = String(player.uniqueId);
  const course = JSON.parse(config.get('course', '{}'));

  if (ctx.args[0] === 'set') {
    if (!player.op) {
      ctx.reply('Настройка доступна оператору.');
      return true;
    }

    const key = ctx.args[1];
    if (!coursePoints.includes(key)) {
      ctx.reply('/parkour set lobby|start|cp1|cp2|finish');
      return true;
    }

    const loc = player.location;
    const world = String(loc.world.name);
    const pos = blockPosition(loc);

    if (!player.onGround || (course.world && course.world !== world)) {
      ctx.reply('Встаньте на блок в мире трассы.');
      return true;
    }

    if (
      coursePoints.some(
        (k) => k !== key && course[k] && sameBlock(course[k], pos),
      )
    ) {
      ctx.reply('Этот блок уже занят другой точкой.');
      return true;
    }

    course.world = world;
    course[key] = pos;
    course.version = (course.version || 0) + 1;

    config.set('course', JSON.stringify(course));
    config.save();

    ctx.reply('Точка сохранена: ' + key);
    return true;
  }

  if (ctx.args[0] === 'leave') {
    closePlayerSession(id);
    ctx.reply('Вы вышли из паркура.');
    return true;
  }

  if (!coursePoints.every((key) => course[key])) {
    ctx.reply('Оператор ещё не настроил все пять точек трассы.');
    return true;
  }

  closePlayerSession(id);
  const root = createRoot(player);
  roots.set(id, root);
  
  root.render(
    <Parkour
      player={player}
      course={course}
      recordKey={'records.v' + course.version + '.' + id}
    />,
  );
  
  return true;
});

events.on(PlayerQuitEvent, (event) =>
  closePlayerSession(String(event.player.uniqueId)),
);

export function onDisable() {
  for (const id of roots.keys()) closePlayerSession(id);
}
