using UnityEngine;

namespace FourthClause
{
    public sealed class ThirdPersonCamera : MonoBehaviour
    {
        public Transform Target {get;set;}
        [SerializeField] private float distance=7.8f,height=4.1f,sensitivity=.12f,smoothing=12f;
        private float yaw,pitch=13f;
        private void LateUpdate()
        {
            if(Target==null)return;
            if(Input.GetMouseButtonDown(0))Cursor.lockState=CursorLockMode.Locked;
            if(Input.GetMouseButtonUp(0))Cursor.lockState=CursorLockMode.None;
            if(Cursor.lockState==CursorLockMode.Locked)
            {
                yaw+=Input.GetAxis("Mouse X")*sensitivity*10f;
                pitch=Mathf.Clamp(pitch-Input.GetAxis("Mouse Y")*sensitivity*10f,-8f,35f);
            }
            var motor=Target.GetComponent<ThirdPersonMotor>();
            if(motor!=null)motor.SetCameraYaw(yaw);
            Quaternion rotation=Quaternion.Euler(pitch,yaw,0);
            Vector3 focus=Target.position+Vector3.up*1.45f;
            Vector3 desired=focus+rotation*new Vector3(0,0,-distance)+Vector3.up*(height-3f);
            transform.position=Vector3.Lerp(transform.position,desired,smoothing*Time.deltaTime);
            transform.rotation=Quaternion.Slerp(transform.rotation,Quaternion.LookRotation(focus-transform.position),smoothing*Time.deltaTime);
        }
    }
}
