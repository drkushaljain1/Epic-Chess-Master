import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { CanvasErrorBoundary } from '@/components/chess/ErrorBoundary';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { GameEnvironment, StarField, GroundPlane, MysticPillars } from '@/components/chess/Environment';
import { AmbientParticles, BoardGlow } from '@/components/chess/ParticleEffects';
import { PostProcessing } from '@/components/chess/PostProcessing';
import { GameUI } from '@/components/chess/GameUI';
import { CameraController } from '@/components/chess/CameraController';

function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-[#06030f] flex items-center justify-center z-50">
      <div className="text-center">
        <div className="text-6xl mb-6 animate-bounce">♟</div>
        <h1 className="text-3xl font-bold text-purple-300 mb-2">Epic Chess</h1>
        <p className="text-gray-500">Loading the battlefield...</p>
        <div className="mt-6 w-48 h-1 bg-gray-800 rounded-full mx-auto overflow-hidden">
          <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full animate-pulse w-full" />
        </div>
      </div>
    </div>
  );
}

function Scene() {
  return (
    <>
      <GameEnvironment />
      <StarField />
      <GroundPlane />
      <MysticPillars />
      <AmbientParticles />
      <BoardGlow />
      <ChessBoard />
      <CameraController />
      <PostProcessing />
    </>
  );
}

export function ChessGame() {
  return (
    <div className="fixed inset-0 bg-[#06030f]">
      <GameUI />

      <CanvasErrorBoundary>
        <Canvas
          shadows
          camera={{ position: [0, 11, 10], fov: 55, near: 0.1, far: 200 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            alpha: false,
            stencil: false,
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>

      {/* Tutorial hint */}
      <div className="fixed bottom-4 left-4 z-20 text-gray-600 text-xs">
        <div>Click a piece to select • Click a highlight to move</div>
        <div>Drag to orbit • Scroll to zoom</div>
      </div>
    </div>
  );
}
