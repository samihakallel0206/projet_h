import { CURRENT_AUTH, EDIT_USER, FAIL_AUTH, LOAD_Auth, LOGOUT_AUTH, SUCCESS_Auth } from "../actionTypes/AuthActionType";

const initialState = {
    isLoad: false,
    users:[],
    user: {},
    errors: [],
    success: [],
    isAuth: false
}

const authReducer = (state = initialState, {type, payload}) => {
  // ✅ AJOUT: Log pour voir si AuthReducer reçoit les actions
  console.log('🔐 AUTH REDUCER: Action:', type, 'Payload:', payload);
  
  switch (type) {
      case LOAD_Auth:
          return {...state, isLoad:true}

          case SUCCESS_Auth:
            console.log('✅ AUTH REDUCER: SUCCESS_Auth - Setting isAuth: true');
            console.log('📦 PAYLOAD STRUCTURE:', payload); // ← DEBUG
            
            // ✅ CORRECTION : Stocker le token
            if (payload.token) {
              localStorage.setItem("token", payload.token);
            }
            
            return {
                ...state,
                isLoad: false,
                user: payload.user || payload, // ← CORRECTION ICI
                success: payload.success,
                isAuth: true,
            }
      
      case CURRENT_AUTH:
          return {
              ...state,
              isLoad: false,
              user: payload,
              isAuth: true,
          }

      case EDIT_USER:
        return {
            ...state,
            isLoad: false,
            user: state.users.map(user=>user._id===payload.id? {...user, ...payload.userToEdit}:user)
        };

      case LOGOUT_AUTH: 
          localStorage.removeItem('token');
          return {
              isLoad: false,
              user: {},
              errors: [],
              success: [],
              isAuth: false,
          }

      case FAIL_AUTH: 
          return {
              ...state,
              isLoad: false,
              errors: payload,
          } 
      
      default:
          return state;
  }
}

export default authReducer;