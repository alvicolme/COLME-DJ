// ============================================
// DJ COLME — WII GLASS WORLD
// Versión corregida
// ============================================

const $ = id => document.getElementById(id);

const audio = $("audio");
const songList = $("songList");
const songForm = $("songForm");

let songs = [];
let currentSong = null;
let toastTimer = null;

let THREE = null;
let targetColor = null;
let sceneObjects = null;

let audioContext = null;
let analyser = null;
let frequencyData = null;

// ============================================
// VENTANAS
// ============================================

function openOverlay(id) {
  $(id).classList.add("open");
  $(id).setAttribute("aria-hidden", "false");
}

function closeOverlay(element) {
  element.classList.remove("open");
  element.setAttribute("aria-hidden", "true");
}

$("openSongs").addEventListener("click", () => openOverlay("songsOverlay"));
$("quickSongs").addEventListener("click", () => openOverlay("songsOverlay"));
$("openHelp").addEventListener("click", () => openOverlay("helpOverlay"));
$("openAdd").addEventListener("click", () => openOverlay("addOverlay"));

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeOverlay(button.closest(".overlay"));
  });
});

document.querySelectorAll(".overlay").forEach(overlay => {
  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeOverlay(overlay);
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelectorAll(".overlay.open").forEach(closeOverlay);
  }
});

// ============================================
// AVISOS
// ============================================

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// ============================================
// BIBLIOTECA DE CANCIONES
// ============================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

songForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("songName").value.trim();
  const artist = $("artistName").value.trim() || "DJ COLME";
  const audioFile = $("audioFile").files[0];
  const coverFile = $("coverFile").files[0];

  if (!name || !audioFile || !coverFile) {
    showToast("Completa los campos obligatorios.");
    return;
  }

  if (!audioFile.type.startsWith("audio/") ||
      !coverFile.type.startsWith("image/")) {
    showToast("Selecciona un audio y una imagen válidos.");
    return;
  }

  songs.push({
    id: crypto.randomUUID(),
    name,
    artist,
    audio: URL.createObjectURL(audioFile),
    cover: URL.createObjectURL(coverFile),
    filename: audioFile.name
  });

  renderSongs();
  songForm.reset();
  closeOverlay($("addOverlay"));
  showToast("¡Mezcla añadida!");
});

function renderSongs() {
  $("songCount").textContent =
    `${songs.length} ${songs.length === 1 ? "MEZCLA" : "MEZCLAS"}`;

  if (songs.length === 0) {
    songList.innerHTML = `
      <div class="empty-state">
        <span>♫</span>
        <b>Tu escenario está esperando música</b>
        <p>Añade tu primera mezcla para empezar.</p>
      </div>
    `;
    return;
  }

  songList.innerHTML = songs.map(song => `
    <article class="song-card">
      <img class="song-art" src="${song.cover}" alt="Portada">
      <h3>${escapeHTML(song.name)}</h3>
      <p>${escapeHTML(song.artist)}</p>
      <div class="song-card-actions">
        <button data-play="${song.id}">▶ Escuchar</button>
        <button class="delete-song" data-delete="${song.id}">×</button>
      </div>
    </article>
  `).join("");
}

songList.addEventListener("click", event => {
  const playButton = event.target.closest("[data-play]");
  const deleteButton = event.target.closest("[data-delete]");

  if (playButton) {
    const song = songs.find(item => item.id === playButton.dataset.play);
    if (song) playSong(song);
  }

  if (deleteButton) {
    const id = deleteButton.dataset.delete;
    const song = songs.find(item => item.id === id);

    if (!song || !confirm(`¿Eliminar "${song.name}"?`)) return;

    if (currentSong?.id === id) {
      audio.pause();
      audio.removeAttribute("src");
      currentSong = null;
      resetPlayer();
    }

    URL.revokeObjectURL(song.audio);
    URL.revokeObjectURL(song.cover);

    songs = songs.filter(item => item.id !== id);
    renderSongs();
    showToast("Mezcla eliminada.");
  }
});

$("carouselLeft").addEventListener("click", () => {
  songList.scrollBy({ left: -420, behavior: "smooth" });
});

$("carouselRight").addEventListener("click", () => {
  songList.scrollBy({ left: 420, behavior: "smooth" });
});

// ============================================
// REPRODUCTOR
// ============================================

async function playSong(song) {
  currentSong = song;

  audio.src = song.audio;
  audio.volume = Number($("volume").value);

  $("playerTitle").textContent = song.name;
  $("playerArtist").textContent = song.artist;
  $("playerCover").src = song.cover;

  changeStageColor(song.cover);

  try {
    await audio.play();
    closeOverlay($("songsOverlay"));
    showToast("¡Que empiece la sesión!");
  } catch (error) {
    showToast("Pulsa reproducir para comenzar.");
  }

  updatePlayButton();
}

function resetPlayer() {
  $("playerTitle").textContent = "DJ COLME";
  $("playerArtist").textContent = "Selecciona una mezcla";
  $("playerCover").removeAttribute("src");
  $("progress").value = 0;
  $("currentTime").textContent = "0:00";
  $("duration").textContent = "0:00";
  $("playButton").textContent = "▶";
  changeStageColor(null);
}

$("playButton").addEventListener("click", async () => {
  if (!currentSong) {
    openOverlay("songsOverlay");
    showToast("Primero selecciona una mezcla.");
    return;
  }

  if (audio.paused) {
    try {
      await audio.play();
    } catch {
      showToast("No se ha podido reproducir.");
    }
  } else {
    audio.pause();
  }

  updatePlayButton();
});

function updatePlayButton() {
  $("playButton").textContent = audio.paused ? "▶" : "Ⅱ";
}

audio.addEventListener("play", updatePlayButton);
audio.addEventListener("pause", updatePlayButton);

audio.addEventListener("loadedmetadata", () => {
  $("duration").textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;

  $("progress").value = audio.currentTime / audio.duration * 100;
  $("currentTime").textContent = formatTime(audio.currentTime);
});

$("progress").addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = Number($("progress").value) / 100 * audio.duration;
  }
});

$("volume").addEventListener("input", () => {
  audio.volume = Number($("volume").value);
});

$("downloadButton").addEventListener("click", () => {
  if (!currentSong) {
    showToast("Selecciona primero una mezcla.");
    return;
  }

  const link = document.createElement("a");
  link.href = currentSong.audio;
  link.download = currentSong.filename;
  link.click();
});

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}// ============================================
// COLOR DINÁMICO DE LA PORTADA
// ============================================

function changeStageColor(imageURL) {
  if (!targetColor) return;

  if (!imageURL) {
    targetColor.set("#8bdfff");
    return;
  }

  const image = new Image();

  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 20;
    canvas.height = 20;

    const context = canvas.getContext("2d", {
      willReadFrequently: true
    });

    context.drawImage(image, 0, 0, 20, 20);

    const pixels = context.getImageData(0, 0, 20, 20).data;

    let red = 0;
    let green = 0;
    let blue = 0;
    let count = 0;

    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 100) continue;

      red += pixels[i];
      green += pixels[i + 1];
      blue += pixels[i + 2];
      count++;
    }

    if (!count) return;

    targetColor.setRGB(
      red / count / 255,
      green / count / 255,
      blue / count / 255
    );

    targetColor.offsetHSL(0, 0.12, 0.12);
  };

  image.src = imageURL;
}

// ============================================
// ESCENARIO 3D
// ============================================

async function start3D() {
  const loading = $("stageLoading");
  const canvas = $("scene");

  try {
    THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
    );

    // CORRECCIÓN: THREE ya está cargado antes de crear el color.
    targetColor = new THREE.Color("#8bdfff");

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      100
    );

    camera.position.set(0, 4.5, 10.5);
    camera.lookAt(0, 1.6, 0);

    // ILUMINACIÓN

    scene.add(
      new THREE.HemisphereLight(0xffffff, 0x9acde5, 2)
    );

    const mainLight = new THREE.DirectionalLight(0xffffff, 3);
    mainLight.position.set(-4, 8, 6);
    scene.add(mainLight);

    const blueLight = new THREE.PointLight(0x7bdcff, 25, 15);
    blueLight.position.set(4, 3, 3);
    scene.add(blueLight);

    // SUELO

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 80),
      new THREE.MeshPhysicalMaterial({
        color: 0xe9f9ff,
        roughness: 0.23,
        metalness: 0.08,
        clearcoat: 1
      })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.05;
    scene.add(floor);

    // PLATAFORMA

    const platformMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.17,
      metalness: 0.12,
      clearcoat: 1
    });

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.9, 4.1, 0.24, 80),
      platformMaterial
    );

    platform.position.y = 0.12;
    scene.add(platform);

    const platformEdge = new THREE.Mesh(
      new THREE.TorusGeometry(3.85, 0.055, 12, 100),
      new THREE.MeshStandardMaterial({
        color: 0x9be5ff,
        metalness: 0.3,
        roughness: 0.2
      })
    );

    platformEdge.rotation.x = Math.PI / 2;
    platformEdge.position.y = 0.25;
    scene.add(platformEdge);

    // ARCO

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.11, 18, 100, Math.PI),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.15,
        metalness: 0.15,
        clearcoat: 1
      })
    );

    arch.position.set(0, 3.05, -1.15);
    scene.add(arch);

    // MESA DJ

    const deskMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf8fdff,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.96
    });

    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.25, 1.65),
      deskMaterial
    );

    desk.position.set(0, 1.35, 1.15);
    scene.add(desk);

    // PATAS

    for (const x of [-2.25, 2.25]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 1.15, 20),
        platformMaterial
      );

      leg.position.set(x, 0.78, 1.15);
      scene.add(leg);
    }

    // PLATOS GIRATORIOS

    const platters = [];

    for (const x of [-1.65, 1.65]) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.78, 0.09, 64),
        new THREE.MeshStandardMaterial({
          color: 0xd8eefa,
          metalness: 0.5,
          roughness: 0.28
        })
      );

      base.position.set(x, 1.53, 1.15);
      scene.add(base);

      const disc = new THREE.Group();
      disc.position.set(x, 1.6, 1.15);
      scene.add(disc);

      const vinyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.055, 64),
        new THREE.MeshStandardMaterial({
          color: 0x263c51,
          roughness: 0.42,
          metalness: 0.35
        })
      );

      disc.add(vinyl);

      const label = new THREE.Mesh(
        new THREE.CircleGeometry(0.23, 40),
        new THREE.MeshStandardMaterial({
          color: 0x86dcff,
          roughness: 0.35
        })
      );

      label.rotation.x = -Math.PI / 2;
      label.position.y = 0.032;
      disc.add(label);

      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.34 + i * 0.07, 0.006, 6, 60),
          new THREE.MeshStandardMaterial({
            color: 0x738a9b
          })
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.032;
        disc.add(ring);
      }

      platters.push(disc);
    }

    // MEZCLADOR

    const mixer = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.09, 1.2),
      new THREE.MeshStandardMaterial({
        color: 0xe8f7ff,
        roughness: 0.2,
        metalness: 0.2
      })
    );

    mixer.position.set(0, 1.54, 1.15);
    scene.add(mixer);

    for (let i = 0; i < 5; i++) {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.12, 24),
        new THREE.MeshStandardMaterial({
          color: 0x80cce9,
          metalness: 0.3
        })
      );

      knob.position.set(-0.35 + i * 0.175, 1.66, 0.95);
      scene.add(knob);
    }

    // ALTAVOCES

    const speakers = [];

    for (const x of [-3.15, 3.15]) {
      const speaker = new THREE.Group();
      speaker.position.set(x, 1.3, -0.1);
      scene.add(speaker);

      const cabinet = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 2.1, 0.65),
        new THREE.MeshPhysicalMaterial({
          color: 0xf5fbff,
          roughness: 0.2,
          clearcoat: 1
        })
      );

      speaker.add(cabinet);

      for (const y of [-0.45, 0.35]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.23, 0.045, 12, 48),
          new THREE.MeshStandardMaterial({
            color: 0x78cce9
          })
        );

        ring.position.set(0, y, 0.34);
        speaker.add(ring);

        const cone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.08, 40),
          new THREE.MeshStandardMaterial({
            color: 0x4e7891,
            metalness: 0.25
          })
        );

        cone.rotation.x = Math.PI / 2;
        cone.position.set(0, y, 0.34);
        speaker.add(cone);
      }

      speakers.push(speaker);
    }

    // PERSONAJE ESTILO MII
 // ============================================
// PERSONAJE ESTILO MII — WII
// ============================================

const character = new THREE.Group();
character.position.set(0, 0.28, 0.1);
scene.add(character);

const skin = new THREE.MeshStandardMaterial({
  color: 0xffd2b5,
  roughness: 0.82
});

const shirt = new THREE.MeshPhysicalMaterial({
  color: 0xe52e36,
  roughness: 0.38,
  clearcoat: 0.5
});

const hairMaterial = new THREE.MeshStandardMaterial({
  color: 0x30231f,
  roughness: 0.9
});

const dark = new THREE.MeshStandardMaterial({
  color: 0x292321
});

const white = new THREE.MeshStandardMaterial({
  color: 0xffffff
});

// CUERPO

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.43, 0.65, 8, 24),
  shirt
);
body.scale.set(1, 1, 0.72);
body.position.y = 1.15;
character.add(body);

// CUELLO

const neck = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.18, 0.25, 24),
  skin
);
neck.position.y = 1.78;
character.add(neck);

// CABEZA

const head = new THREE.Group();
head.position.set(0, 2.35, 0);
character.add(head);

const face = new THREE.Mesh(
  new THREE.SphereGeometry(0.58, 48, 40),
  skin
);
face.scale.set(0.91, 1.08, 0.82);
head.add(face);

// OREJAS

for (const side of [-1, 1]) {
  const ear = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 24, 20),
    skin
  );
  ear.scale.set(0.75, 1.15, 0.55);
  ear.position.set(side * 0.52, -0.02, 0);
  head.add(ear);
}

// PELO

const hair = new THREE.Mesh(
  new THREE.SphereGeometry(
    0.59, 40, 32, 0, Math.PI * 2, 0, Math.PI * 0.49
  ),
  hairMaterial
);
hair.position.y = 0.12;
head.add(hair);

// FLEQUILLO

for (let i = -2; i <= 2; i++) {
  const lock = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 20, 16),
    hairMaterial
  );
  lock.scale.set(1.1, 0.8, 0.7);
  lock.position.set(i * 0.16, 0.34 - Math.abs(i) * 0.025, 0.43);
  head.add(lock);
}

// CEJAS Y OJOS

for (const side of [-1, 1]) {
  const eyebrow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.025, 0.13, 4, 8),
    hairMaterial
  );
  eyebrow.rotation.z = side * -0.08;
  eyebrow.position.set(side * 0.19, 0.19, 0.47);
  head.add(eyebrow);

  const eyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 24, 20),
    white
  );
  eyeWhite.scale.set(0.85, 1.2, 0.4);
  eyeWhite.position.set(side * 0.19, 0.045, 0.475);
  head.add(eyeWhite);

  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.043, 20, 16),
    dark
  );
  pupil.position.set(side * 0.19, 0.045, 0.511);
  head.add(pupil);
}

// NARIZ

const nose = new THREE.Mesh(
  new THREE.SphereGeometry(0.075, 24, 20),
  skin
);
nose.scale.set(0.8, 1, 0.85);
nose.position.set(0, -0.07, 0.49);
head.add(nose);

// BOCA

const smileCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.13, -0.22, 0.47),
  new THREE.Vector3(-0.07, -0.27, 0.49),
  new THREE.Vector3(0, -0.28, 0.50),
  new THREE.Vector3(0.07, -0.27, 0.49),
  new THREE.Vector3(0.13, -0.22, 0.47)
]);

const smile = new THREE.Mesh(
  new THREE.TubeGeometry(smileCurve, 24, 0.014, 8, false),
  new THREE.MeshStandardMaterial({ color: 0x854c43 })
);
head.add(smile);

// BRAZOS Y MANOS

const arms = [];

for (const side of [-1, 1]) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.43, 1.48, 0);
  character.add(pivot);

  const arm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.48, 6, 16),
    shirt
  );
  arm.rotation.z = side * -0.22;
  arm.position.y = -0.28;
  pivot.add(arm);

  const hand = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 20),
    skin
  );
  hand.position.set(0, -0.58, 0.02);
  pivot.add(hand);

  arms.push(pivot);
}

// PIERNAS Y ZAPATOS

for (const x of [-0.21, 0.21]) {
  const leg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.13, 0.43, 6, 16),
    dark
  );
  leg.position.set(x, 0.43, 0);
  character.add(leg);

  const shoe = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 24, 20),
    dark
  );
  shoe.scale.set(1.2, 0.65, 1.5);
  shoe.position.set(x, 0.13, 0.07);
  character.add(shoe);
}
    

    // PARTÍCULAS

    const particles = [];

    for (let i = 0; i < 35; i++) {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(
          0.035 + Math.random() * 0.045, 12, 12
        ),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x73cfff,
          emissiveIntensity: 1.4
        })
      );

      particle.position.set(
        (Math.random() - 0.5) * 8,
        0.5 + Math.random() * 4,
        -1.5 + Math.random() * 3
      );

      scene.add(particle);
      particles.push(particle);
    }

    sceneObjects = {
      renderer,
      scene,
      camera,
      platters,
      speakers,
      character,
      head,
      arms,
      particles,
      blueLight,
      platformEdge,
      shirt
    };

    loading.classList.add("hidden");

    // REDIMENSIONAR

    function resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }

    window.addEventListener("resize", resize);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    // ANIMACIÓN

    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);

      const time = clock.getElapsedTime();
      const playing = !audio.paused && !audio.ended;

      let bass = 0;

      if (playing && analyser && frequencyData) {
        analyser.getByteFrequencyData(frequencyData);

        for (let i = 0; i < 12; i++) {
          bass += frequencyData[i];
        }

        bass = bass / 12 / 255;
      }

      const movement = playing ? 1 : 0.25;

      platters.forEach(platter => {
        platter.rotation.y += playing ? 0.11 : 0.002;
      });

      character.position.y =
        0.28 + Math.sin(time * 3.5) * 0.07 * movement;

      character.rotation.z =
        Math.sin(time * 2.5) * 0.07 * movement;

      head.rotation.z =
        Math.sin(time * 4) * 0.13 * movement;

      head.rotation.x =
        Math.sin(time * 3) * 0.08 * movement;

      arms[0].rotation.z =
        -0.35 + Math.sin(time * 5) * 0.65 * movement;

      arms[1].rotation.z =
        0.35 - Math.cos(time * 5) * 0.65 * movement;

      speakers.forEach(speaker => {
        speaker.scale.y = 1 + bass * 0.06;
      });

      blueLight.intensity = 18 + bass * 45;

      platformEdge.material.color.lerp(targetColor, 0.035);
      shirt.color.lerp(targetColor, 0.018);

      particles.forEach((particle, index) => {
        particle.position.y += 0.002 + bass * 0.012;

        if (particle.position.y > 4.8) {
          particle.position.y = 0.4;
        }

        particle.material.emissiveIntensity =
          0.7 + Math.sin(time * 2 + index) * 0.4 + bass;
      });

      renderer.render(scene, camera);
    }

    animate();

    // ANALIZADOR DE AUDIO

    audio.addEventListener("play", async () => {
      try {
        if (!audioContext) {
          audioContext = new AudioContext();
          analyser = audioContext.createAnalyser();
          analyser.fftSize = 256;

          const source =
            audioContext.createMediaElementSource(audio);

          source.connect(analyser);
          analyser.connect(audioContext.destination);

          frequencyData =
            new Uint8Array(analyser.frequencyBinCount);
        }

        if (audioContext.state === "suspended") {
          await audioContext.resume();
        }
      } catch (error) {
        console.warn("Analizador de audio no disponible:", error);
      }
    });

  } catch (error) {
    console.error("Error al iniciar el escenario 3D:", error);

    loading.textContent =
      "No se ha podido cargar el escenario 3D. Comprueba tu conexión.";
  }
}

// ============================================
// INICIAR WEB
// ============================================

renderSongs();
start3D();
