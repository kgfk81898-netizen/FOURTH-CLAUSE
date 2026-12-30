using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace FourthClause
{
    /// <summary>Applies a predictable PC/mobile rendering baseline before the world is spawned.</summary>
    public static class RenderingQualityBootstrap
    {
        public static void Apply()
        {
            bool mobile = Application.isMobilePlatform;
            QualitySettings.vSyncCount = mobile ? 0 : 1;
            Application.targetFrameRate = mobile ? 30 : 60;
            QualitySettings.antiAliasing = mobile ? 2 : 4;
            QualitySettings.shadows = ShadowQuality.All;
            QualitySettings.shadowResolution = mobile ? ShadowResolution.Medium : ShadowResolution.High;
            QualitySettings.shadowDistance = mobile ? 35f : 110f;
            QualitySettings.shadowCascades = mobile ? 2 : 4;
            QualitySettings.lodBias = mobile ? 1.1f : 2f;
            QualitySettings.maximumLODLevel = 0;
            QualitySettings.streamingMipmapsActive = true;
            QualitySettings.streamingMipmapsMemoryBudget = mobile ? 384f : 1024f;

            if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset urp)
            {
                urp.renderScale = mobile ? 0.85f : 1f;
                urp.shadowDistance = mobile ? 35f : 110f;
                urp.msaaSampleCount = mobile ? 2 : 4;
                urp.supportsHDR = !mobile;
            }

            Debug.Log($"[FOURTH CLAUSE] Rendering profile: {(mobile ? "Mobile Balanced" : "PC High")}; target {Application.targetFrameRate} FPS.");
        }
    }
}