using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace FourthClause
{
    /// <summary>Creates a playable greybox city block at runtime while the final art assets are produced.</summary>
    public sealed class RuntimeBootstrap : MonoBehaviour
    {
        [Header("World")]
        [SerializeField] private int blockCount = 5;
        [SerializeField] private float blockSpacing = 42f;
        [SerializeField] private Material roadMaterial;
        [SerializeField] private Material sidewalkMaterial;
        [SerializeField] private Material facadeMaterial;
        [SerializeField] private Material glassMaterial;

        private void Start()
        {
            Application.targetFrameRate = 60;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            BuildLighting();
            BuildCity();
            BuildPlayer();
        }

        private void BuildLighting()
        {
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(.28f,.34f,.39f);
            RenderSettings.ambientEquatorColor = new Color(.16f,.19f,.21f);
            RenderSettings.ambientGroundColor = new Color(.07f,.08f,.09f);
            RenderSettings.fog = true;
            RenderSettings.fogColor = new Color(.38f,.42f,.44f);
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogDensity = .0025f;
            var sun = new GameObject("Washington • Overcast Sun").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.intensity = 1.25f;
            sun.color = new Color(1f,.91f,.78f);
            sun.transform.rotation = Quaternion.Euler(42f,-28f,0f);
            sun.shadows = LightShadows.Soft;
        }

        private void BuildCity()
        {
            roadMaterial ??= MakeMaterial("Wet asphalt", new Color(.105f,.12f,.13f), .18f, .72f);
            sidewalkMaterial ??= MakeMaterial("Concrete", new Color(.38f,.39f,.37f), .05f, .88f);
            facadeMaterial ??= MakeMaterial("Warm stone", new Color(.42f,.39f,.34f), .05f, .82f);
            glassMaterial ??= MakeMaterial("Blue glass", new Color(.055f,.12f,.16f), .72f, .2f);
            int half = blockCount / 2;
            float extent = blockCount * blockSpacing;
            CreatePrimitive("City ground", PrimitiveType.Cube, new Vector3(0,-.8f,0), new Vector3(extent*2,.8f,extent*2), new Color(.16f,.19f,.17f));
            for (int i=-half;i<=half;i++)
            {
                float p=i*blockSpacing;
                CreatePrimitive("North-South asphalt",PrimitiveType.Cube,new Vector3(p,.02f,0),new Vector3(13,.12f,extent*2),roadMaterial);
                CreatePrimitive("East-West asphalt",PrimitiveType.Cube,new Vector3(0,.02f,p),new Vector3(extent*2,.12f,13),roadMaterial);
                CreateRoadMarkings(p, extent);
            }
            for(int x=-half;x<half;x++)
            for(int z=-half;z<half;z++)
            {
                float cx=(x+.5f)*blockSpacing, cz=(z+.5f)*blockSpacing;
                BuildBlock(cx,cz,blockSpacing-15f);
            }
        }

        private void CreateRoadMarkings(float p,float extent)
        {
            var paint=MakeMaterial("Road paint",new Color(.77f,.76f,.69f),0,.6f);
            for(float z=-extent;z<extent;z+=11f)
                CreatePrimitive("Broken lane line",PrimitiveType.Cube,new Vector3(p,.095f,z),new Vector3(.13f,.025f,4.2f),paint);
        }

        private void BuildBlock(float x,float z,float size)
        {
            CreatePrimitive("Sidewalk block",PrimitiveType.Cube,new Vector3(x,.13f,z),new Vector3(size,.28f,size),sidewalkMaterial);
            int count=Random.Range(2,4);
            for(int i=0;i<count;i++)
            {
                float w=Random.Range(8f,13f), d=Random.Range(9f,14f), h=Random.Range(13f,34f);
                float bx=x+Random.Range(-size*.32f,size*.32f), bz=z+Random.Range(-size*.32f,size*.32f);
                var building=CreatePrimitive("Stone facade",PrimitiveType.Cube,new Vector3(bx,h*.5f+.28f,bz),new Vector3(w,h,d),facadeMaterial);
                building.isStatic=true;
                AddWindows(bx,bz,w,h,d);
                CreatePrimitive("Roof parapet",PrimitiveType.Cube,new Vector3(bx,h+.62f,bz),new Vector3(w+.25f,1.1f,d+.25f),facadeMaterial);
            }
        }

        private void AddWindows(float x,float z,float width,float height,float depth)
        {
            int floors=Mathf.Max(2,Mathf.FloorToInt(height/3.1f));
            int columns=Mathf.Max(2,Mathf.FloorToInt(width/2.4f));
            for(int floor=0;floor<floors;floor++)
            for(int col=0;col<columns;col++)
            {
                float wx=x-width*.5f+.9f+col*(width-1.8f)/columns;
                float wy=1.4f+floor*2.8f;
                CreatePrimitive("Facade window",PrimitiveType.Cube,new Vector3(wx,wy,z-depth*.5f-.035f),new Vector3(.9f,1.35f,.07f),glassMaterial);
            }
        }

        private void BuildPlayer()
        {
            var player=CreatePrimitive("Cole Mercer • placeholder rig",PrimitiveType.Capsule,new Vector3(0,1.05f,-8),new Vector3(.75f,1.9f,.5f),MakeMaterial("Character placeholder",new Color(.12f,.16f,.18f),.05f,.8f));
            player.AddComponent<CharacterController>();
            player.AddComponent<ThirdPersonMotor>();
            var cameraObject=new GameObject("Gameplay Camera");
            var cam=cameraObject.AddComponent<Camera>();
            cam.fieldOfView=62f; cam.nearClipPlane=.08f; cam.farClipPlane=450f;
            cameraObject.tag="MainCamera";
            var follow=cameraObject.AddComponent<ThirdPersonCamera>();
            follow.Target=player.transform;
            cameraObject.transform.position=player.transform.position+new Vector3(0,4.2f,-7.5f);
        }

        private static GameObject CreatePrimitive(string name,PrimitiveType type,Vector3 pos,Vector3 scale,Material material)
        {
            var go=GameObject.CreatePrimitive(type);go.name=name;go.transform.position=pos;go.transform.localScale=scale;
            if(material!=null)go.GetComponent<Renderer>().sharedMaterial=material;
            return go;
        }
        private static Material MakeMaterial(string name,Color color,float metallic,float roughness)
        {
            var shader=Shader.Find("Universal Render Pipeline/Lit")??Shader.Find("Standard");
            var m=new Material(shader){name=name,color=color};
            if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",metallic);
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",1f-roughness);
            return m;
        }
    }
}
