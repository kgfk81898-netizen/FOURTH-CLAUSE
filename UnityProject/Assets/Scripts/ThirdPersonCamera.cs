using UnityEngine;
using UnityEngine.InputSystem;

namespace FourthClause
{
    public sealed class ThirdPersonCamera : MonoBehaviour
    {
        public Transform Target {get;set;}
        [SerializeField] private float distance=7.8f,height=4.1f,sensitivity=.12f,smoothing=12f;
        private float yaw,pitch=13f;
        private Vector2 lastPointer;
        private bool dragging;
        private void LateUpdate()
        {
            if(Target==null)return;
            var mouse=Mouse.current;
            if(mouse!=null)
            {
                if(mouse.leftButton.wasPressedThisFrame){lastPointer=mouse.position.ReadValue();dragging=true;}
                if(mouse.leftButton.wasReleasedThisFrame)dragging=false;
                if(dragging&&mouse.leftButton.isPressed)
                {
                    Vector2 now=mouse.position.ReadValue();Vector2 delta=now-lastPointer;lastPointer=now;
                    yaw+=delta.x*sensitivity;pitch=Mathf.Clamp(pitch-delta.y*sensitivity,-8f,35f);
                }
            }
            Quaternion rotation=Quaternion.Euler(pitch,yaw,0);
            Vector3 focus=Target.position+Vector3.up*1.45f;
            Vector3 desired=focus+rotation*new Vector3(0,0,-distance)+Vector3.up*(height-3f);
            transform.position=Vector3.Lerp(transform.position,desired,smoothing*Time.deltaTime);
            transform.rotation=Quaternion.Slerp(transform.rotation,Quaternion.LookRotation(focus-transform.position),smoothing*Time.deltaTime);
        }
    }
}
