using UnityEngine;
using UnityEngine.Rendering;

namespace FourthClause
{
    /// <summary>Builds the first playable greybox scene. Art and gameplay systems are added in later stages.</summary>
    public sealed class RuntimeBootstrap : MonoBehaviour
    {
        [SerializeField] private int blockCount = 5;
        [SerializeField] private float blockSpacing = 42f;
        [SerializeField] private Material roadMaterial, sidewalkMaterial, facadeMaterial, glassMaterial;
        [SerializeField] private Material entranceMaterial;
        [SerializeField] private Material streetFurnitureMaterial;
        [SerializeField] private Material signalHousingMaterial;
        [SerializeField] private Material signalRedMaterial;
        [SerializeField] private Material signalAmberMaterial;
        [SerializeField] private Material signalGreenMaterial;

        private void Start()
        {
            RenderingQualityBootstrap.Apply();
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            Random.InitState(412);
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
            var sun = new GameObject("Overcast Sun").AddComponent<Light>();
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
            entranceMaterial ??= MakeMaterial("Dark entrance metal", new Color(.055f,.065f,.07f), .28f, .48f);
            streetFurnitureMaterial ??= MakeMaterial("Street furniture charcoal", new Color(.12f,.14f,.15f), .32f, .58f);
            signalHousingMaterial ??= MakeMaterial("Traffic signal housing", new Color(.025f,.03f,.035f), .25f, .5f);
            signalRedMaterial ??= MakeMaterial("Traffic signal red lens", new Color(.55f,.025f,.018f), 0f, .25f);
            signalAmberMaterial ??= MakeMaterial("Traffic signal amber lens", new Color(.65f,.28f,.015f), 0f, .25f);
            signalGreenMaterial ??= MakeMaterial("Traffic signal green lens", new Color(.025f,.42f,.12f), 0f, .25f);
            int half = blockCount / 2;
            float extent = blockCount * blockSpacing;
            var ground=CreatePrimitive("City ground", PrimitiveType.Cube, new Vector3(0,-.8f,0), new Vector3(extent*2,.8f,extent*2), MakeMaterial("City ground", new Color(.16f,.19f,.17f), 0f, .9f));
            ground.isStatic=true;
            for (int i=-half;i<=half;i++)
            {
                float p=i*blockSpacing;
                var northSouth=CreatePrimitive("North-South road",PrimitiveType.Cube,new Vector3(p,.02f,0),new Vector3(13,.12f,extent*2),roadMaterial);
                northSouth.isStatic=true;
                var eastWest=CreatePrimitive("East-West road",PrimitiveType.Cube,new Vector3(0,.02f,p),new Vector3(extent*2,.12f,13),roadMaterial);
                eastWest.isStatic=true;
            }
            CreateRoadMarkings(extent);
            CreateStreetLights(extent);
            CreateTrafficSignals(extent);
            for(int x=-half;x<half;x++)
            for(int z=-half;z<half;z++)
                BuildBlock((x+.5f)*blockSpacing,(z+.5f)*blockSpacing,blockSpacing-15f);
        }

        private void CreateRoadMarkings(float extent)
        {
            var vertices=new System.Collections.Generic.List<Vector3>();
            var triangles=new System.Collections.Generic.List<int>();
            var uvs=new System.Collections.Generic.List<Vector2>();
            int half=blockCount/2;
            for(int i=-half;i<=half;i++)
            {
                float x=i*blockSpacing;
                for(float z=-extent;z<extent;z+=11f)
                {
                    int start=vertices.Count;
                    vertices.Add(new Vector3(x-.065f,.108f,z-2.1f));
                    vertices.Add(new Vector3(x-.065f,.108f,z+2.1f));
                    vertices.Add(new Vector3(x+.065f,.108f,z+2.1f));
                    vertices.Add(new Vector3(x+.065f,.108f,z-2.1f));
                    uvs.Add(new Vector2(0,0)); uvs.Add(new Vector2(0,1));
                    uvs.Add(new Vector2(1,1)); uvs.Add(new Vector2(1,0));
                    triangles.Add(start); triangles.Add(start+1); triangles.Add(start+2);
                    triangles.Add(start); triangles.Add(start+2); triangles.Add(start+3);
                }
            }
            // Add matching broken lane markings to the east-west roads.
            for(int i=-half;i<=half;i++)
            {
                float z=i*blockSpacing;
                for(float x=-extent;x<extent;x+=11f)
                {
                    int start=vertices.Count;
                    vertices.Add(new Vector3(x-2.1f,.108f,z-.065f));
                    vertices.Add(new Vector3(x-2.1f,.108f,z+.065f));
                    vertices.Add(new Vector3(x+2.1f,.108f,z+.065f));
                    vertices.Add(new Vector3(x+2.1f,.108f,z-.065f));
                    uvs.Add(new Vector2(0,0)); uvs.Add(new Vector2(0,1));
                    uvs.Add(new Vector2(1,1)); uvs.Add(new Vector2(1,0));
                    triangles.Add(start); triangles.Add(start+1); triangles.Add(start+2);
                    triangles.Add(start); triangles.Add(start+2); triangles.Add(start+3);
                }
            }

            var mesh=new Mesh { name="Combined road markings" };
            mesh.indexFormat=vertices.Count>65535
                ? UnityEngine.Rendering.IndexFormat.UInt32
                : UnityEngine.Rendering.IndexFormat.UInt16;
            mesh.SetVertices(vertices);
            mesh.SetTriangles(triangles,0);
            mesh.SetUVs(0,uvs);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            var markings=new GameObject("Combined road markings");
            markings.transform.SetParent(transform,false);
            markings.AddComponent<MeshFilter>().sharedMesh=mesh;
            var renderer=markings.AddComponent<MeshRenderer>();
            renderer.sharedMaterial=MakeMaterial("Road paint",new Color(.77f,.76f,.69f),0,.6f);
            markings.isStatic=true;
        }
        private void CreateStreetLights(float extent)
        {
            int half=blockCount/2;
            for(int i=-half;i<=half;i++)
            {
                float p=i*blockSpacing;
                AddStreetLight(new Vector3(p+4.8f,.0f,-extent+8f),Quaternion.Euler(0,0,0));
                AddStreetLight(new Vector3(p-4.8f,.0f,extent-8f),Quaternion.Euler(0,180f,0));
                AddStreetLight(new Vector3(-extent+8f,.0f,p-4.8f),Quaternion.Euler(0,90f,0));
                AddStreetLight(new Vector3(extent-8f,.0f,p+4.8f),Quaternion.Euler(0,-90f,0));
            }
        }

        private void AddStreetLight(Vector3 basePosition,Quaternion rotation)
        {
            var pole=CreatePrimitive("Street light pole",PrimitiveType.Cylinder,
                basePosition+new Vector3(0,3.1f,0),new Vector3(.11f,3.1f,.11f),streetFurnitureMaterial);
            pole.isStatic=true;

            var arm=CreatePrimitive("Street light arm",PrimitiveType.Cube,
                basePosition+rotation*new Vector3(.0f,5.95f,.55f),
                new Vector3(.12f,.12f,1.2f),streetFurnitureMaterial);
            arm.transform.rotation=rotation;
            arm.isStatic=true;

            var lamp=CreatePrimitive("Street light head",PrimitiveType.Cube,
                basePosition+rotation*new Vector3(0,5.85f,1.05f),
                new Vector3(.38f,.16f,.62f),streetFurnitureMaterial);
            lamp.transform.rotation=rotation;
            lamp.isStatic=true;
        }

        private void CreateTrafficSignals(float extent)
        {
            int half=blockCount/2;
            for(int x=-half;x<=half;x++)
            for(int z=-half;z<=half;z++)
            {
                Vector3 intersection=new Vector3(x*blockSpacing,0f,z*blockSpacing);
                AddTrafficSignal(intersection+new Vector3(7.2f,0f,7.2f),Quaternion.Euler(0,180f,0));
                AddTrafficSignal(intersection+new Vector3(-7.2f,0f,-7.2f),Quaternion.Euler(0,0f,0));
            }
        }

        private void AddTrafficSignal(Vector3 position,Quaternion rotation)
        {
            var pole=CreatePrimitive("Traffic signal pole",PrimitiveType.Cylinder,
                position+new Vector3(0,2.0f,0),new Vector3(.09f,2.0f,.09f),streetFurnitureMaterial);
            pole.isStatic=true;

            var housing=CreatePrimitive("Traffic signal housing",PrimitiveType.Cube,
                position+rotation*new Vector3(0,4.0f,.12f),new Vector3(.48f,1.25f,.28f),signalHousingMaterial);
            housing.transform.rotation=rotation;
            housing.isStatic=true;

            AddSignalLens(position,rotation,new Vector3(0,4.38f,.275f),signalRedMaterial,"Red");
            AddSignalLens(position,rotation,new Vector3(0,4.0f,.275f),signalAmberMaterial,"Amber");
            AddSignalLens(position,rotation,new Vector3(0,3.62f,.275f),signalGreenMaterial,"Green");
        }

        private void AddSignalLens(Vector3 origin,Quaternion rotation,Vector3 localOffset,Material material,string label)
        {
            var lens=CreatePrimitive("Traffic signal "+label,PrimitiveType.Sphere,
                origin+rotation*localOffset,new Vector3(.22f,.22f,.08f),material);
            lens.isStatic=true;
        }

        private void BuildBlock(float x,float z,float size)
        {
            var sidewalk=CreatePrimitive("Sidewalk block",PrimitiveType.Cube,new Vector3(x,.13f,z),new Vector3(size,.28f,size),sidewalkMaterial);
            sidewalk.isStatic=true;
            int count=Random.Range(2,4);
            for(int i=0;i<count;i++)
            {
                float w=Random.Range(8f,13f), d=Random.Range(9f,14f), h=Random.Range(13f,34f);
                float bx=x+Random.Range(-size*.32f,size*.32f), bz=z+Random.Range(-size*.32f,size*.32f);
                var building=CreatePrimitive("Stone facade",PrimitiveType.Cube,new Vector3(bx,h*.5f+.28f,bz),new Vector3(w,h,d),facadeMaterial);
                building.isStatic=true;
                AddWindows(bx,bz,w,h,d);
                AddEntrance(bx,bz,w,d);
                var roof=CreatePrimitive("Roof parapet",PrimitiveType.Cube,new Vector3(bx,h+.62f,bz),new Vector3(w+.25f,1.1f,d+.25f),facadeMaterial);
                roof.isStatic=true;
            }
        }

        private void AddEntrance(float x,float z,float width,float depth)
        {
            // A recessed-looking ground-floor entrance on the street-facing side.
            float doorWidth=Mathf.Min(1.8f,width*.24f);
            float doorHeight=2.45f;
            float frontZ=z-depth*.5f-.09f;
            var door=CreatePrimitive(
                "Building entrance door",
                PrimitiveType.Cube,
                new Vector3(x,.28f+doorHeight*.5f,frontZ),
                new Vector3(doorWidth,doorHeight,.12f),
                entranceMaterial);
            door.isStatic=true;

            // Small stone lintel gives the otherwise flat greybox facade a readable entrance.
            var lintel=CreatePrimitive(
                "Entrance lintel",
                PrimitiveType.Cube,
                new Vector3(x,.28f+doorHeight+.12f,frontZ+.015f),
                new Vector3(doorWidth+.35f,.24f,.2f),
                facadeMaterial);
            lintel.isStatic=true;
        }

        private void AddWindows(float x,float z,float width,float height,float depth)
        {
            int floors=Mathf.Max(2,Mathf.FloorToInt(height/3.1f));
            int frontColumns=Mathf.Max(2,Mathf.FloorToInt(width/2.4f));
            int sideColumns=Mathf.Max(2,Mathf.FloorToInt(depth/2.4f));
            var vertices=new System.Collections.Generic.List<Vector3>();
            var triangles=new System.Collections.Generic.List<int>();
            var uvs=new System.Collections.Generic.List<Vector2>();
            float left=x-width*.5f;
            float right=x+width*.5f;
            float front=z-depth*.5f-.045f;
            float back=z+depth*.5f+.045f;

            for(int floor=0;floor<floors;floor++)
            {
                float bottom=1.4f+floor*2.8f;
                float top=bottom+1.35f;

                for(int col=0;col<frontColumns;col++)
                {
                    float a=left+.9f+col*(width-1.8f)/frontColumns;
                    AddWindowQuad(vertices,triangles,uvs,
                        new Vector3(a,bottom,front),new Vector3(a,top,front),
                        new Vector3(a+.9f,top,front),new Vector3(a+.9f,bottom,front));
                    AddWindowQuad(vertices,triangles,uvs,
                        new Vector3(a,bottom,back),new Vector3(a+.9f,bottom,back),
                        new Vector3(a+.9f,top,back),new Vector3(a,top,back));
                }

                for(int col=0;col<sideColumns;col++)
                {
                    float a=front+.9f+col*(depth-1.8f)/sideColumns;
                    AddWindowQuad(vertices,triangles,uvs,
                        new Vector3(left,bottom,a),new Vector3(left,bottom,a+.9f),
                        new Vector3(left,top,a+.9f),new Vector3(left,top,a));
                    AddWindowQuad(vertices,triangles,uvs,
                        new Vector3(right,bottom,a),new Vector3(right,top,a),
                        new Vector3(right,top,a+.9f),new Vector3(right,bottom,a+.9f));
                }
            }

            var mesh=new Mesh { name="Combined four-side facade windows" };
            mesh.indexFormat=vertices.Count>65535
                ? UnityEngine.Rendering.IndexFormat.UInt32
                : UnityEngine.Rendering.IndexFormat.UInt16;
            mesh.SetVertices(vertices);
            mesh.SetTriangles(triangles,0);
            mesh.SetUVs(0,uvs);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();

            var windows=new GameObject("Combined facade windows");
            windows.transform.SetParent(transform,false);
            windows.AddComponent<MeshFilter>().sharedMesh=mesh;
            var renderer=windows.AddComponent<MeshRenderer>();
            renderer.sharedMaterial=glassMaterial;
            windows.isStatic=true;
        }

        private static void AddWindowQuad(
            System.Collections.Generic.List<Vector3> vertices,
            System.Collections.Generic.List<int> triangles,
            System.Collections.Generic.List<Vector2> uvs,
            Vector3 bottomLeft,Vector3 topLeft,Vector3 topRight,Vector3 bottomRight)
        {
            int start=vertices.Count;
            vertices.Add(bottomLeft);
            vertices.Add(topLeft);
            vertices.Add(topRight);
            vertices.Add(bottomRight);
            uvs.Add(new Vector2(0,0));
            uvs.Add(new Vector2(0,1));
            uvs.Add(new Vector2(1,1));
            uvs.Add(new Vector2(1,0));
            triangles.Add(start);
            triangles.Add(start+1);
            triangles.Add(start+2);
            triangles.Add(start);
            triangles.Add(start+2);
            triangles.Add(start+3);
        }

        private void BuildPlayer()
        {
            var player=CreatePrimitive("Cole Mercer • greybox",PrimitiveType.Capsule,new Vector3(0,1.05f,-8),new Vector3(.75f,1.9f,.5f),MakeMaterial("Character placeholder",new Color(.12f,.16f,.18f),.05f,.8f));
            var capsule=player.GetComponent<CapsuleCollider>();
            if(capsule!=null) Destroy(capsule);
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
            // Use a shader supported by the active render pipeline. The project currently has the URP package installed but no serialized URP asset assigned, so selecting URP/Lit unconditionally can render every generated surface magenta in the Built-in pipeline.
            bool usingUrp=GraphicsSettings.currentRenderPipeline!=null;
            var shader=usingUrp?Shader.Find("Universal Render Pipeline/Lit"):Shader.Find("Standard");
            shader??=Shader.Find("Standard");
            if(shader==null)throw new System.InvalidOperationException("FOURTH CLAUSE could not find a compatible material shader.");
            var m=new Material(shader){name=name,color=color};
            if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",metallic);
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",1f-roughness);
            return m;
        }
    }
}
