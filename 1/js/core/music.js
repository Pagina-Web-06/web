/* Reproduce la canción de cumpleaños desde un archivo de audio local.
   Mantiene la misma API pública para que app.js no cambie. */
window.BirthdayMusic = (function () {
  "use strict";

  var SRC = "el-cantacumple-feliz-cumpleanos-a-ti.m4a";
  var audio = null;
  var playing = false;
  var failed = false;
  var listeners = [];

  function getState() {
    return { playing: playing, available: !failed };
  }

  function emit() {
    var snapshot = getState();
    listeners.forEach(function (listener) {
      try {
        listener(snapshot);
      } catch (error) {
        /* Un listener no debe romper la música. */
      }
    });
  }

  function ensureAudio() {
    if (audio || failed) return audio;

    try {
      audio = new Audio(SRC);
      audio.preload = "auto";
      audio.loop = true;
      audio.volume = 0.9;

      audio.addEventListener("playing", function () {
        playing = true;
        emit();
      });

      audio.addEventListener("pause", function () {
        playing = false;
        emit();
      });

      audio.addEventListener("ended", function () {
        playing = false;
        emit();
      });

      audio.addEventListener("error", function () {
        failed = true;
        playing = false;
        emit();
      });
    } catch (error) {
      failed = true;
      audio = null;
      emit();
    }

    return audio;
  }

  function play() {
    var el = ensureAudio();
    if (!el || failed) {
      emit();
      return Promise.resolve(false);
    }

    try {
      var result = el.play();
      if (result && typeof result.then === "function") {
        return result.then(function () {
          playing = !el.paused;
          emit();
          return playing;
        }).catch(function () {
          playing = false;
          emit();
          return false;
        });
      }
      playing = !el.paused;
      emit();
      return Promise.resolve(playing);
    } catch (error) {
      playing = false;
      emit();
      return Promise.resolve(false);
    }
  }

  function pause() {
    if (!audio) return;
    try {
      audio.pause();
    } catch (error) {
      /* Ignorar. */
    }
    playing = false;
    emit();
  }

  function toggle() {
    if (playing) {
      pause();
      return Promise.resolve(false);
    }
    return play();
  }

  function subscribe(listener) {
    if (typeof listener !== "function") return function () {};
    listeners.push(listener);
    listener(getState());
    return function () {
      listeners = listeners.filter(function (item) {
        return item !== listener;
      });
    };
  }

  return {
    play: play,
    pause: pause,
    toggle: toggle,
    getState: getState,
    subscribe: subscribe
  };
})();
