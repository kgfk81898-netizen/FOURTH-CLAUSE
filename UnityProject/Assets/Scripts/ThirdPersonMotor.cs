using UnityEngine;

namespace FourthClause
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class ThirdPersonMotor : MonoBehaviour
    {
        [SerializeField] private float walkSpeed=4.2f, runSpeed=6.8f, turnSpeed=12f, gravity=-22f;
        [SerializeField] private Transform cameraTransform;
        private CharacterController controller;
        private Vector3 verticalVelocity;
        private float yaw;

        private void Awake(){controller=GetComponent<CharacterController>();yaw=transform.eulerAngles.y;}
        private void Update()
        {
            Vector2 input=new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical"));
            input=Vector2.ClampMagnitude(input,1f);
            Vector3 forward;
            Vector3 right;
            Transform activeCamera=cameraTransform!=null?cameraTransform:(Camera.main!=null?Camera.main.transform:null);
            if(activeCamera!=null)
            {
                forward=activeCamera.forward;
                forward.y=0f;
                forward=forward.sqrMagnitude>.0001f?forward.normalized:Quaternion.Euler(0,yaw,0)*Vector3.forward;

                right=activeCamera.right;
                right.y=0f;
                right=right.sqrMagnitude>.0001f?right.normalized:Quaternion.Euler(0,yaw,0)*Vector3.right;
            }
            else
            {
                forward=Quaternion.Euler(0,yaw,0)*Vector3.forward;
                right=Quaternion.Euler(0,yaw,0)*Vector3.right;
            }

            Vector3 move=forward*input.y+right*input.x;
            if(move.sqrMagnitude>.02f)
            {
                var desired=Quaternion.LookRotation(move);
                transform.rotation=Quaternion.Slerp(transform.rotation,desired,turnSpeed*Time.deltaTime);
            }
            float speed=Input.GetKey(KeyCode.LeftShift)?runSpeed:walkSpeed;
            if(controller.isGrounded&&verticalVelocity.y<0)verticalVelocity.y=-2f;
            verticalVelocity.y+=gravity*Time.deltaTime;
            controller.Move((move*speed+verticalVelocity)*Time.deltaTime);
        }
    }
}
