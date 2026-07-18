# Sopicidio Web Game - Agent Instructions

Este proyecto es una versión jugable web del libro "Sopicidio".

Objetivo:
Crear una experiencia interactiva tipo expediente detectivesco, visualmente atractiva, con casos jugables, animaciones, pistas y resolución final.

Inspiración:
La experiencia debe recordar a juegos narrativos de misterio tipo murdoku.com/play, pero sin copiar su diseño, textos, mecánicas exactas, marca ni assets.

Estética:
- Expediente policial
- Blanco, crema, gris oscuro y negro
- Tipografía tipo máquina de escribir para textos narrativos
- Titulares grandes y contundentes
- Sellos como CONFIDENCIAL, TOP SECRET, CASO CERRADO
- Animaciones suaves: aparición de pistas, hover en objetos, selección de letras, transición entre escenas

Stack preferido:
- React + TypeScript + Vite
- Tailwind CSS
- Framer Motion
- Zustand para estado global
- Datos de casos en JSON o TypeScript

Reglas:
- Patrón de programación Mobile-First
- Separar lógica de juego, datos de casos y componentes visuales.
- No dejar textos quemados dentro de componentes si pertenecen a un caso.
- Diseñar pensando en muchos casos futuros.
- Priorizar versión mobile y desktop.
- Código limpio, modular y documentado.