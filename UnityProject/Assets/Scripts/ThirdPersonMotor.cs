using UnityEngine;
using UnityEngine.InputSystem;

namespace FourthClause
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class ThirdPersonMotor : MonoBehaviour
    {
        [SerializeField] private float walkSpeed=4.2f, runSpeed=6.8f, turnSpeed=12f, gravity=-22f;
        private CharacterController controller;
        private Vector3 verticalVelocity;
        private Vector2 touchMove;
        private bool sprint;
        private float yaw;

        private void Awake(){controller=GetComponent<CharacterController>();yaw=transform.eulerAngles.y;}
        private void Update()
        {
            Vector2 input=Vector2.zero;
            var keyboard=Keyboard.current;
            if(keyboard!=null)
            {
                if(keyboard.aKey.isPressed||keyboard.leftArrowKey.isPressed)input.x-=1;
                if(keyboard.dKey.isPressed||keyboard.rightArrowKey.isPressed)input.x+=1;
                if(keyboard.sKey.isPressed||keyboard.downArrowKey.isPressed)input.y-=1;
                if(keyboard.wKey.isPressed||keyboard.upArrowKey.isPressed)input.y+=1;
                sprint=keyboard.leftShiftKey.isPressed;
            }
            if(input.sqrMagnitude<.01f)input=touchMove;
            input=Vector2.ClampMagnitude(input,1f);
            var forward=Quaternion.Euler(0,yaw,0)*Vector3.forward;
            var right=Quaternion.Euler(0,yaw,0)*Vector3.right;
            Vector3 move=forward*input.y+right*input.x;
            if(move.sqrMagnitude>.02f)
            {
                var desired=Quaternion.LookRotation(move);
                transform.rotation=Quaternion.Slerp(transform.rotation,desired,turnSpeed*Time.deltaTime);
            }
            float speed=(sprint)?runSpeed:walkSpeed;
            if(controller.isGrounded&&verticalVelocity.y<0)verticalVelocity.y=-2f;
            verticalVelocity.y+=gravity*Time.deltaTime;
            controller.Move((move*speed+verticalVelocity)*Time.deltaTime);
        }
        public void SetTouchMove(Vector2 value){touchMove=Vector2.ClampMagnitude(value,1f);}
        public void SetSprint(bool value){sprint=value;}
        public void SetCameraYaw(float value){yaw=value;}
    }
}
