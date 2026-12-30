using UnityEngine;
using UnityEngine.Rendering;

namespace FourthClause
{
    /// <summary>Single-system rain effect tuned for the current PC/mobile greybox.</summary>
    public sealed class RainEffectBootstrap : MonoBehaviour
    {
        public Transform FollowTarget { get; set; }

        private ParticleSystem rain;
        private ParticleSystemRenderer rainRenderer;

        private void Start()
        {
            bool mobile = Application.isMobilePlatform;
            var go = new GameObject("Rain Streak Particles");
            go.transform.SetParent(transform, false);
            rain = go.AddComponent<ParticleSystem>();
            rainRenderer = go.GetComponent<ParticleSystemRenderer>();

            var main = rain.main;
            main.loop = true;
            main.playOnAwake = false;
            main.duration = 5f;
            main.startLifetime = new ParticleSystem.MinMaxCurve(1.15f, 1.65f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(17f, 22f);
            main.startSize = new ParticleSystem.MinMaxCurve(.018f, .035f);
            main.startColor = new Color(.68f, .75f, .79f, .42f);
            main.maxParticles = mobile ? 650 : 2600;
            main.simulationSpace = ParticleSystemSimulationSpace.World;
            main.gravityModifier = 0f;
            main.cullingMode = ParticleSystemCullingMode.Automatic;

            var emission = rain.emission;
            emission.enabled = true;
            emission.rateOverTime = mobile ? 260f : 1050f;

            var shape = rain.shape;
            shape.enabled = true;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(25f, .2f, 25f);
            shape.position = new Vector3(0f, 13f, 0f);

            var velocity = rain.velocityOverLifetime;
            velocity.enabled = true;
            velocity.space = ParticleSystemSimulationSpace.World;
            velocity.x = new ParticleSystem.MinMaxCurve(-.45f, .45f);
            velocity.y = new ParticleSystem.MinMaxCurve(-21f, -17f);
            velocity.z = new ParticleSystem.MinMaxCurve(-.35f, .35f);

            var color = rain.colorOverLifetime;
            color.enabled = true;
            var gradient = new Gradient();
            gradient.SetKeys(
                new[] { new GradientColorKey(new Color(.64f,.72f,.77f),0f), new GradientColorKey(new Color(.78f,.83f,.86f),1f) },
                new[] { new GradientAlphaKey(.0f,0f), new GradientAlphaKey(.48f,.12f), new GradientAlphaKey(.35f,.82f), new GradientAlphaKey(.0f,1f) });
            color.color = new ParticleSystem.MinMaxGradient(gradient);

            rainRenderer.renderMode = ParticleSystemRenderMode.StretchedBillboard;
            rainRenderer.lengthScale = 2.8f;
            rainRenderer.velocityScale = .08f;
            rainRenderer.shadowCastingMode = ShadowCastingMode.Off;
            rainRenderer.receiveShadows = false;
            rainRenderer.sharedMaterial = CreateRainMaterial();

            rain.Play();
        }

        private void LateUpdate()
        {
            if (FollowTarget == null) return;
            Vector3 target = FollowTarget.position;
            transform.position = new Vector3(target.x, 0f, target.z);
        }

        private static Material CreateRainMaterial()
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Particles/Unlit");
            if (shader == null) shader = Shader.Find("Particles/Standard Unlit");
            if (shader == null) shader = Shader.Find("Universal Render Pipeline/Unlit");
            var material = new Material(shader) { name = "Rain - translucent streaks" };
            if (material.HasProperty("_BaseColor"))
                material.SetColor("_BaseColor", new Color(.72f,.8f,.84f,.48f));
            if (material.HasProperty("_Color"))
                material.SetColor("_Color", new Color(.72f,.8f,.84f,.48f));
            if (material.HasProperty("_Surface")) material.SetFloat("_Surface", 1f);
            if (material.HasProperty("_Blend")) material.SetFloat("_Blend", 0f);
            material.renderQueue = 3000;
            return material;
        }
    }
}