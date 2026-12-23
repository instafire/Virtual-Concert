// Capture only the stage canvas and its direct audio bus. No device inputs.
export function recorder(getCanvas, prepare, notify) {
  let target = null,
    writer = null,
    finished = Promise.resolve(),
    resolveStop
  const stopButton = document.querySelector('[data-id="stop"]')
  function stop() {
    if (writer && writer.state !== 'inactive') writer.stop()
    return finished
  }
  function start(name, source) {
    if (writer) return
    const canvas = getCanvas()
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      notify('Recording requires a browser that supports MediaRecorder and canvas capture.')
      return false
    }
    const type = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ].find((t) => MediaRecorder.isTypeSupported(t))
    if (!type) {
      notify('No supported recording format was found.')
      return false
    }
    const chunks = []
    let audio, out, stream
    function cleanup() {
      stopButton.hidden = true
      if (out) audio?.disconnect(out)
      stream?.getTracks().forEach((t) => t.stop())
      writer = null
      target = null
      resolveStop?.()
      resolveStop = null
    }
    try {
      audio = source ?? prepare()
      out = audio.context.createMediaStreamDestination()
      audio.connect(out)
      target = canvas
      stream = canvas.captureStream(30)
      stream.addTrack(out.stream.getAudioTracks()[0])
      writer = new MediaRecorder(stream, {
        mimeType: type,
        videoBitsPerSecond: 9000000,
        audioBitsPerSecond: 160000,
      })
      finished = new Promise((done) => (resolveStop = done))
      writer.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      writer.onerror = () => {
        notify('Recording stopped. Check browser support and available memory.')
        stop()
      }
      writer.onstop = () => {
        cleanup()
        if (!chunks.length) {
          notify('No frames were recorded.')
          return
        }
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob(chunks, { type }))
        a.download =
          'Cypher - ' +
          name +
          ' - ' +
          new Date().toISOString().slice(0, 19).replaceAll(':', '-') +
          (type.includes('webm') ? '.webm' : '.mp4')
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 60000)
        notify('Recording ready. Check your browser downloads.')
      }
      writer.start(1000)
      stopButton.hidden = false
      return true
    } catch (e) {
      cleanup()
      notify('Recording couldn’t start in this browser.')
      console.warn(e)
      return false
    }
  }
  return {
    start,
    stop,
    stopIfUsing(canvas) {
      if (target === canvas) stop()
    },
    pause(on) {
      if (on && writer?.state === 'recording') writer.pause()
      if (!on && writer?.state === 'paused') writer.resume()
    },
    get active() {
      return !!writer
    },
  }
}
