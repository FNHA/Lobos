#!/bin/sh
# Prepara recursos/*.mp3 a partir de grabaciones con licencia libre. Uso: sh herramientas/sonidos.sh <carpeta con blanket, moodist y k (sfx-brain-kit)>
S=$1;O=$(dirname $0)/../recursos;B=$S/blanket/data/resources/sounds;M=$S/moodist/public/sounds;K=$S/k/package/audio
f(){ ffmpeg -v error -y -ss $2 -t $3 -i "$1" -af "$4" -ac ${6:-1} -ar 44100 -b:a ${7:-64k} $O/$5.mp3; }
# bucles: el final se funde con el principio al reproducir (ver audio.js)
f $B/summer-night.ogg 2 30 loudnorm=I=-26 l_noche 2 80k
f $B/fireplace.ogg 0 25 loudnorm=I=-27 l_fuego
f $B/birds.ogg 5 34 loudnorm=I=-26 l_dia 2 80k
f $M/animals/wolf.mp3 1.5 19 "loudnorm=I=-19,afade=t=out:st=16:d=3" lobo1
f $M/animals/wolf.mp3 28.8 9.5 "loudnorm=I=-19,afade=t=out:st=7.5:d=2" lobo2
f $M/animals/owl.mp3 3 3 loudnorm=I=-24 buho
f $K/cinematic-hits/cinematic-drum-massive.wav 0 4 loudnorm=I=-16 golpe
f $K/cinematic-hits/cinematic-drum-big.wav 0 3 loudnorm=I=-20 tambor
f $K/booms-and-bass/bass-rumble-long.wav 0 5 loudnorm=I=-20 rumor
f $K/cinematic-hits/cinematic-metal-big.wav 0 3 loudnorm=I=-20 metal
f $K/time/time-clock.wav 0 3 loudnorm=I=-24 reloj
f $M/animals/crows.mp3 28 5 "loudnorm=I=-22,afade=t=in:d=0.3,afade=t=out:st=3.5:d=1.5" cuervos
f $M/rain/thunder.mp3 0.6 6.5 "loudnorm=I=-18,afade=t=out:st=4.5:d=2" trueno
f $M/things/bubbles.mp3 0 5 "loudnorm=I=-24,afade=t=out:st=3.5:d=1.5" caldero
f $M/nature/howling-wind.mp3 5 22 loudnorm=I=-30 l_viento
