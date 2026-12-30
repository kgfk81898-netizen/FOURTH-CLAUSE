using UnityEngine;

namespace FourthClause
{
    public sealed class ThirdPersonCamera : MonoBehaviour
    {
        public Transform Target {get;set;}
        [SerializeField] private float distance=7.8f,height=4.1f,sensitivity=.12f,smoothing=12f;
        private float yaw,pitch=13f;
        private int lookFingerId=-1;
        private Vector2 lastTouchPosition;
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

            // Touch-look for Android: the first active finger rotates the camera.
            if(Input.touchCount>0)
            {
                Touch touch=Input.GetTouch(0);
                if(touch.phase==TouchPhase.Began)
                {
                    lookFingerId=touch.fingerId;
                    lastTouchPosition=touch.position;
                }
                else if(touch.fingerId==lookFingerId && touch.phase==TouchPhase.Moved)
                {
                    Vector2 delta=touch.position-lastTouchPosition;
                    yaw+=delta.x*sensitivity;
                    pitch=Mathf.Clamp(pitch-delta.y*sensitivity,-8f,35f);
                    lastTouchPosition=touch.position;
                }
                else if(touch.fingerId==lookFingerId && (touch.phase==TouchPhase.Ended || touch.phase==TouchPhase.Canceled))
                {
                    lookFingerId=-1;
                }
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
