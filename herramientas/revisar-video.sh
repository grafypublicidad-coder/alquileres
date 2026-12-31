#!/bin/sh
# Un cuadro por segundo en una sola lámina, con las zonas que tapan Instagram y TikTok sombreadas.
# Uso: sh herramientas/revisar-video.sh out/video.mp4 lamina.jpg
set -e
ffmpeg -v error -y -i "$1" -vf "fps=1,drawbox=0:0:iw:230:black@0.25:fill,drawbox=0:1536:iw:384:black@0.25:fill,scale=216:-1,tile=10x6:padding=6" -frames:v 1 "$2"
# Tramos en negro (cuadros vacíos): no tiene que salir ninguno.
ffmpeg -hide_banner -i "$1" -vf blackdetect=d=0.03:pix_th=0.05 -an -f null - 2>&1 | grep black_start || echo "Sin cuadros en negro"
