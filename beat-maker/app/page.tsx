"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Play, Pause, Square, RotateCcw, Save, Share2, Volume2, Music, Drum, Piano, Guitar } from "lucide-react"

// Audio context and nodes
let audioContext: AudioContext | null = null
let masterGainNode: GainNode | null = null

// Instrument samples (using Web Audio API oscillators for demo)
const instruments = {
  kick: { name: "Kick", icon: Drum, color: "bg-red-500" },
  snare: { name: "Snare", icon: Drum, color: "bg-blue-500" },
  hihat: { name: "Hi-Hat", icon: Drum, color: "bg-green-500" },
  openhat: { name: "Open Hat", icon: Drum, color: "bg-yellow-500" },
  bass: { name: "Bass", icon: Music, color: "bg-purple-500" },
  lead: { name: "Lead", icon: Piano, color: "bg-pink-500" },
  pad: { name: "Pad", icon: Guitar, color: "bg-indigo-500" },
  perc: { name: "Perc", icon: Drum, color: "bg-orange-500" },
}

const presetPatterns = {
  "Hip Hop": {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  },
  House: {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    hihat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    openhat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  },
  Techno: {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    bass: [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    hihat: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  },
}

export default function BeatMaker() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [bpm, setBpm] = useState([120])
  const [volume, setVolume] = useState([80])
  const [pattern, setPattern] = useState<Record<string, number[]>>(() => {
    const initialPattern: Record<string, number[]> = {}
    Object.keys(instruments).forEach((instrument) => {
      initialPattern[instrument] = new Array(16).fill(0)
    })
    return initialPattern
  })
  const [selectedInstrument, setSelectedInstrument] = useState("kick")
  const [effects, setEffects] = useState({
    reverb: 0,
    delay: 0,
    distortion: 0,
  })

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const stepDuration = useRef(0)

  // Initialize audio context
  const initAudio = useCallback(async () => {
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      masterGainNode = audioContext.createGain()
      masterGainNode.connect(audioContext.destination)
    }
    if (audioContext.state === "suspended") {
      await audioContext.resume()
    }
  }, [])

  // Create sound for each instrument
  const playSound = useCallback(async (instrument: string) => {
    if (!audioContext || !masterGainNode) return

    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    const filterNode = audioContext.createBiquadFilter()

    // Configure sound based on instrument
    switch (instrument) {
      case "kick":
        oscillator.frequency.setValueAtTime(60, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        gainNode.gain.setValueAtTime(0.8, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        filterNode.type = "lowpass"
        filterNode.frequency.value = 100
        break
      case "snare":
        oscillator.frequency.setValueAtTime(200, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.6, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2)
        filterNode.type = "highpass"
        filterNode.frequency.value = 1000
        break
      case "hihat":
        oscillator.frequency.setValueAtTime(8000, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
        filterNode.type = "highpass"
        filterNode.frequency.value = 5000
        break
      case "openhat":
        oscillator.frequency.setValueAtTime(6000, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        filterNode.type = "highpass"
        filterNode.frequency.value = 4000
        break
      case "bass":
        oscillator.frequency.setValueAtTime(80, audioContext.currentTime)
        oscillator.type = "sawtooth"
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.8)
        filterNode.type = "lowpass"
        filterNode.frequency.value = 200
        break
      case "lead":
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
        oscillator.type = "square"
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        filterNode.type = "bandpass"
        filterNode.frequency.value = 1000
        break
      case "pad":
        oscillator.frequency.setValueAtTime(220, audioContext.currentTime)
        oscillator.type = "sine"
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1.0)
        filterNode.type = "lowpass"
        filterNode.frequency.value = 800
        break
      case "perc":
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        filterNode.type = "bandpass"
        filterNode.frequency.value = 1200
        break
    }

    oscillator.connect(filterNode)
    filterNode.connect(gainNode)
    gainNode.connect(masterGainNode)

    oscillator.start()
    oscillator.stop(audioContext.currentTime + 1)
  }, [])

  // Update master volume
  useEffect(() => {
    if (masterGainNode) {
      masterGainNode.gain.value = volume[0] / 100
    }
  }, [volume])

  // Calculate step duration based on BPM
  useEffect(() => {
    stepDuration.current = (60 / bpm[0] / 4) * 1000 // 16th notes
  }, [bpm])

  // Playback loop
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((prev) => {
          const nextStep = (prev + 1) % 16

          // Play sounds for active steps
          Object.keys(instruments).forEach((instrument) => {
            if (pattern[instrument][nextStep]) {
              playSound(instrument)
            }
          })

          return nextStep
        })
      }, stepDuration.current)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPlaying, pattern, playSound])

  const handlePlay = async () => {
    await initAudio()
    setIsPlaying(true)
  }

  const handlePause = () => {
    setIsPlaying(false)
  }

  const handleStop = () => {
    setIsPlaying(false)
    setCurrentStep(0)
  }

  const handleReset = () => {
    setIsPlaying(false)
    setCurrentStep(0)
    const newPattern: Record<string, number[]> = {}
    Object.keys(instruments).forEach((instrument) => {
      newPattern[instrument] = new Array(16).fill(0)
    })
    setPattern(newPattern)
  }

  const toggleStep = (instrument: string, step: number) => {
    setPattern((prev) => ({
      ...prev,
      [instrument]: prev[instrument].map((value, index) => (index === step ? (value ? 0 : 1) : value)),
    }))
  }

  const loadPreset = (presetName: string) => {
    const preset = presetPatterns[presetName as keyof typeof presetPatterns]
    const newPattern = { ...pattern }

    Object.keys(preset).forEach((instrument) => {
      if (newPattern[instrument]) {
        newPattern[instrument] = [...preset[instrument as keyof typeof preset]]
      }
    })

    setPattern(newPattern)
  }

  const savePattern = () => {
    const patternData = {
      pattern,
      bpm: bpm[0],
      effects,
      timestamp: new Date().toISOString(),
    }
    localStorage.setItem("beatmaker-pattern", JSON.stringify(patternData))
    alert("Pattern saved!")
  }

  const sharePattern = async () => {
    const patternData = {
      pattern,
      bpm: bpm[0],
      effects,
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: "My Beat Pattern",
          text: "Check out this beat I made!",
          url: window.location.href + "?pattern=" + encodeURIComponent(JSON.stringify(patternData)),
        })
      } catch (err) {
        console.log("Error sharing:", err)
      }
    } else {
      // Fallback: copy to clipboard
      const shareUrl = window.location.href + "?pattern=" + encodeURIComponent(JSON.stringify(patternData))
      navigator.clipboard.writeText(shareUrl)
      alert("Share link copied to clipboard!")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-black/20 backdrop-blur-sm border-white/10">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-white flex items-center gap-2">
              <Music className="w-8 h-8" />
              Beat Maker Studio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-4">
              {/* Transport Controls */}
              <div className="flex items-center gap-2">
                {!isPlaying ? (
                  <Button onClick={handlePlay} size="lg" className="bg-green-600 hover:bg-green-700">
                    <Play className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button onClick={handlePause} size="lg" className="bg-yellow-600 hover:bg-yellow-700">
                    <Pause className="w-5 h-5" />
                  </Button>
                )}
                <Button onClick={handleStop} size="lg" variant="outline">
                  <Square className="w-5 h-5" />
                </Button>
                <Button onClick={handleReset} size="lg" variant="outline">
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </div>

              {/* BPM Control */}
              <div className="flex items-center gap-2 min-w-[200px]">
                <span className="text-white text-sm font-medium">BPM:</span>
                <Slider value={bpm} onValueChange={setBpm} min={60} max={180} step={1} className="flex-1" />
                <span className="text-white text-sm font-mono w-12">{bpm[0]}</span>
              </div>

              {/* Volume Control */}
              <div className="flex items-center gap-2 min-w-[150px]">
                <Volume2 className="w-4 h-4 text-white" />
                <Slider value={volume} onValueChange={setVolume} min={0} max={100} step={1} className="flex-1" />
                <span className="text-white text-sm font-mono w-8">{volume[0]}</span>
              </div>

              {/* Save/Share */}
              <div className="flex items-center gap-2 ml-auto">
                <Button onClick={savePattern} variant="outline" size="sm">
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
                <Button onClick={sharePattern} variant="outline" size="sm">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Sequencer */}
          <div className="lg:col-span-3">
            <Card className="bg-black/20 backdrop-blur-sm border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Sequencer</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-300">Step:</span>
                  <Badge variant="outline" className="text-white border-white/20">
                    {currentStep + 1}/16
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(instruments).map(([key, instrument]) => (
                    <div key={key} className="flex items-center gap-2">
                      <Button
                        variant={selectedInstrument === key ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedInstrument(key)}
                        className={`w-20 ${instrument.color} text-white border-white/20`}
                      >
                        <instrument.icon className="w-4 h-4 mr-1" />
                        {instrument.name}
                      </Button>
                      <div className="flex gap-1 flex-1">
                        {pattern[key].map((active, index) => (
                          <Button
                            key={index}
                            variant={active ? "default" : "outline"}
                            size="sm"
                            onClick={() => toggleStep(key, index)}
                            className={`
                              w-8 h-8 p-0 transition-all
                              ${active ? `${instrument.color} text-white` : "bg-white/10 text-white border-white/20"}
                              ${currentStep === index ? "ring-2 ring-yellow-400" : ""}
                            `}
                          >
                            {index + 1}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Panel */}
          <div className="space-y-6">
            {/* Presets */}
            <Card className="bg-black/20 backdrop-blur-sm border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-lg">Presets</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Object.keys(presetPatterns).map((preset) => (
                    <Button
                      key={preset}
                      variant="outline"
                      onClick={() => loadPreset(preset)}
                      className="w-full text-white border-white/20 hover:bg-white/10"
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Effects */}
            <Card className="bg-black/20 backdrop-blur-sm border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-lg">Effects</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-300 block mb-2">Reverb</label>
                    <Slider
                      value={[effects.reverb]}
                      onValueChange={(value) => setEffects((prev) => ({ ...prev, reverb: value[0] }))}
                      min={0}
                      max={100}
                      step={1}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300 block mb-2">Delay</label>
                    <Slider
                      value={[effects.delay]}
                      onValueChange={(value) => setEffects((prev) => ({ ...prev, delay: value[0] }))}
                      min={0}
                      max={100}
                      step={1}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300 block mb-2">Distortion</label>
                    <Slider
                      value={[effects.distortion]}
                      onValueChange={(value) => setEffects((prev) => ({ ...prev, distortion: value[0] }))}
                      min={0}
                      max={100}
                      step={1}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Sample Library */}
            <Card className="bg-black/20 backdrop-blur-sm border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-lg">Sample Library</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="drums" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-white/10">
                    <TabsTrigger value="drums" className="text-white">
                      Drums
                    </TabsTrigger>
                    <TabsTrigger value="bass" className="text-white">
                      Bass
                    </TabsTrigger>
                    <TabsTrigger value="melody" className="text-white">
                      Melody
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="drums" className="space-y-2 mt-4">
                    {["Trap Kit", "House Kit", "Techno Kit"].map((kit) => (
                      <Button
                        key={kit}
                        variant="outline"
                        size="sm"
                        className="w-full text-white border-white/20 bg-transparent"
                      >
                        {kit}
                      </Button>
                    ))}
                  </TabsContent>
                  <TabsContent value="bass" className="space-y-2 mt-4">
                    {["808 Bass", "Sub Bass", "Acid Bass"].map((bass) => (
                      <Button
                        key={bass}
                        variant="outline"
                        size="sm"
                        className="w-full text-white border-white/20 bg-transparent"
                      >
                        {bass}
                      </Button>
                    ))}
                  </TabsContent>
                  <TabsContent value="melody" className="space-y-2 mt-4">
                    {["Piano Loop", "Synth Lead", "Pad"].map((melody) => (
                      <Button
                        key={melody}
                        variant="outline"
                        size="sm"
                        className="w-full text-white border-white/20 bg-transparent"
                      >
                        {melody}
                      </Button>
                    ))}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
