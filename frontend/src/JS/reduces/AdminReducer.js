/*
import { 
  DELETE_USER, 
  FAIL_USER, 
  Get_All_USERS, 
  LOAD_USER, 
  GET_USER_REQUEST, 
  GET_USER_SUCCESS, 
  UPDATE_USER_SUCCESS
} from "../actionTypes/AdminActionType";

const initialState = {
    users: [],
    selectedUser: null, // 🟢 NOUVEAU: pour stocker l'utilisateur sélectionné
    isLoadUser: false,
    errors: []
}

const adminReducer = (state = initialState, { type, payload }) => {
  console.log('🟢 ADMIN REDUCER: Action:', type, 'Payload:', payload);
  
  switch (type) {
      case LOAD_USER: 
      case GET_USER_REQUEST: // 🟢 NOUVEAU: gère le chargement pour getUserById
          return { ...state, isLoadUser: true };

      case Get_All_USERS:
          const safeUsers = Array.isArray(payload) ? payload : [];
          console.log('🟢 ADMIN REDUCER: Users à sauvegarder:', safeUsers.length);
          return { 
            ...state, 
            users: safeUsers, 
            isLoadUser: false,
            errors: [] // 🟢 Reset errors on success
          };

      case GET_USER_SUCCESS: // 🟢 NOUVEAU: gère la récupération d'un utilisateur par ID
          console.log('🟢 ADMIN REDUCER: Utilisateur sélectionné sauvegardé');
          return { 
            ...state, 
            selectedUser: payload, 
            isLoadUser: false,
            errors: [] // 🟢 Reset errors on success
          };

      case DELETE_USER:
          if (!payload?._id) {
              console.warn('⚠️ ADMIN REDUCER: Payload invalide pour DELETE');
              return { ...state, isLoadUser: false };
          }
          const newListUser = state.users.filter(user => user._id !== payload._id);
          return { 
            ...state, 
            users: newListUser, 
            isLoadUser: false,
            errors: [] // 🟢 Reset errors on success
          };

          case UPDATE_USER_SUCCESS:
            return { 
                ...state, 
                isLoadUser: false,
                // Mettre à jour l'utilisateur dans la liste
                users: state.users.map(user => 
                    user._id === payload._id ? payload : user
                ),
                selectedUser: payload,
                errors: []
            };

      case FAIL_USER:
          return { 
            ...state, 
            isLoadUser: false, 
            errors: payload,
            selectedUser: null // 🟢 Reset selectedUser en cas d'erreur
          };

      default:
          return state;
  }
}

export default adminReducer; */
/*okkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
import { 
    DELETE_USER, 
    FAIL_USER, 
    Get_All_USERS, 
    LOAD_USER, 
    GET_USER_REQUEST, 
    GET_USER_SUCCESS, 
    UPDATE_USER_SUCCESS,
    EDIT_USER_SUCCESS // 🟢 AJOUTER CET IMPORT
  } from "../actionTypes/AdminActionType";
  
  const initialState = {
      users: [],
      selectedUser: null,
      isLoadUser: false,
      errors: []
  }
  
  const adminReducer = (state = initialState, { type, payload }) => {
    console.log('🟢 ADMIN REDUCER: Action:', type, 'Payload:', payload);
    
    switch (type) {
        case LOAD_USER: 
        case GET_USER_REQUEST:
            return { ...state, isLoadUser: true };
  
        case Get_All_USERS:
            const safeUsers = Array.isArray(payload) ? payload : [];
            console.log('🟢 ADMIN REDUCER: Users à sauvegarder:', safeUsers.length);
            return { 
              ...state, 
              users: safeUsers, 
              isLoadUser: false,
              errors: []
            };
  
        case GET_USER_SUCCESS:
            console.log('🟢 ADMIN REDUCER: Utilisateur sélectionné sauvegardé');
            return { 
              ...state, 
              selectedUser: payload, 
              isLoadUser: false,
              errors: []
            };
  
        // ✅ CORRECTION CRITIQUE : Gérer EDIT_USER (action utilisée par updateUserProfile)
        case EDIT_USER_SUCCESS:
            console.log('🟢 ADMIN REDUCER: EDIT_USER - Mise à jour utilisateur');
            console.log('📦 Payload EDIT_USER:', payload);
            
            // 🟢 IMPORTANT : Toujours arrêter le loading
            let newState = {
              ...state, 
              isLoadUser: false, // ✅ ARRÊTER LE LOADING
              errors: []
            };
            
            // Si payload contient userToUpdate (structure du backend)
            if (payload && payload.userToUpdate) {
                const updatedUser = payload.userToUpdate;
                newState = {
                    ...newState,
                    // Mettre à jour dans la liste des users
                    users: state.users.map(user => 
                        user._id === updatedUser._id ? updatedUser : user
                    ),
                    // Mettre à jour l'utilisateur sélectionné si c'est le même
                    selectedUser: state.selectedUser && state.selectedUser._id === updatedUser._id 
                        ? updatedUser 
                        : state.selectedUser
                };
            } 
            // Si payload est directement l'utilisateur mis à jour
            else if (payload && payload._id) {
                newState = {
                    ...newState,
                    users: state.users.map(user => 
                        user._id === payload._id ? payload : user
                    ),
                    selectedUser: state.selectedUser && state.selectedUser._id === payload._id 
                        ? payload 
                        : state.selectedUser
                };
            }
            
            console.log('✅ ADMIN REDUCER: État après EDIT_USER:', newState);
            return newState;
  
        // ✅ CONSERVER UPDATE_USER_SUCCESS pour compatibilité
        case UPDATE_USER_SUCCESS:
            console.log('🟢 ADMIN REDUCER: UPDATE_USER_SUCCESS');
            if (!payload?._id) {
                console.warn('⚠️ Payload UPDATE_USER_SUCCESS invalide');
                return { ...state, isLoadUser: false };
            }
            
            return { 
                ...state, 
                isLoadUser: false, // ✅ ARRÊTER LE LOADING
                users: state.users.map(user => 
                    user._id === payload._id ? payload : user
                ),
                selectedUser: payload,
                errors: []
            };
  
        case DELETE_USER:
            if (!payload?._id) {
                console.warn('⚠️ ADMIN REDUCER: Payload invalide pour DELETE');
                return { ...state, isLoadUser: false };
            }
            const newListUser = state.users.filter(user => user._id !== payload._id);
            return { 
              ...state, 
              users: newListUser, 
              isLoadUser: false,
              errors: []
            };
  
        case FAIL_USER:
            return { 
              ...state, 
              isLoadUser: false, // ✅ ARRÊTER LE LOADING en cas d'erreur
              errors: payload,
              selectedUser: null
            };
  
        default:
            return state;
    }
  }
  
  export default adminReducer; */


  import { 
    DELETE_USER, 
    FAIL_USER, 
    Get_All_USERS, 
    LOAD_USER, 
    GET_USER_REQUEST, 
    GET_USER_SUCCESS, 
    EDIT_USER_SUCCESS
  } from "../actionTypes/AdminActionType";
  
  const initialState = {
      users: [],
      selectedUser: null,
      isLoadUser: false,
      errors: []
  }
  
  const adminReducer = (state = initialState, { type, payload }) => {
    console.log('🟢 ADMIN REDUCER: Action:', type, 'Payload:', payload);
    
    switch (type) {
        case LOAD_USER: 
        case GET_USER_REQUEST:
            return { ...state, isLoadUser: true };
  
        case Get_All_USERS:
            const safeUsers = Array.isArray(payload) ? payload : [];
            console.log('🟢 ADMIN REDUCER: Users à sauvegarder:', safeUsers.length);
            return { 
              ...state, 
              users: safeUsers, 
              isLoadUser: false,
              errors: []
            };
  
        case GET_USER_SUCCESS:
            console.log('🟢 ADMIN REDUCER: Utilisateur sélectionné sauvegardé');
            return { 
              ...state, 
              selectedUser: payload, 
              isLoadUser: false,
              errors: []
            };
  
        // ✅ CORRECTION CRITIQUE : Gérer EDIT_USER_SUCCESS pour les mises à jour admin
        case EDIT_USER_SUCCESS:
            console.log('🟢 ADMIN REDUCER: EDIT_USER_SUCCESS - Mise à jour utilisateur par admin');
            console.log('📦 Payload EDIT_USER_SUCCESS:', payload);
            
            // 🟢 IMPORTANT : Toujours arrêter le loading
            let newState = {
              ...state, 
              isLoadUser: false, // ✅ ARRÊTER LE LOADING
              errors: []
            };
            
            // Si payload contient userToUpdate (structure du backend admin)
            if (payload && payload.userToUpdate) {
                const updatedUser = payload.userToUpdate;
                newState = {
                    ...newState,
                    // Mettre à jour dans la liste des users
                    users: state.users.map(user => 
                        user._id === updatedUser._id ? updatedUser : user
                    ),
                    // Mettre à jour l'utilisateur sélectionné si c'est le même
                    selectedUser: state.selectedUser && state.selectedUser._id === updatedUser._id 
                        ? updatedUser 
                        : state.selectedUser
                };
                console.log('✅ ADMIN REDUCER: Utilisateur mis à jour dans la liste');
            } 
            // Si payload est directement l'utilisateur mis à jour
            else if (payload && payload._id) {
                newState = {
                    ...newState,
                    users: state.users.map(user => 
                        user._id === payload._id ? payload : user
                    ),
                    selectedUser: state.selectedUser && state.selectedUser._id === payload._id 
                        ? payload 
                        : state.selectedUser
                };
                console.log('✅ ADMIN REDUCER: Utilisateur mis à jour directement');
            }
            
            console.log('✅ ADMIN REDUCER: État après EDIT_USER_SUCCESS:', newState);
            return newState;
  
        case DELETE_USER:
            if (!payload?._id) {
                console.warn('⚠️ ADMIN REDUCER: Payload invalide pour DELETE');
                return { ...state, isLoadUser: false };
            }
            const newListUser = state.users.filter(user => user._id !== payload._id);
            return { 
              ...state, 
              users: newListUser, 
              isLoadUser: false,
              errors: []
            };
  
        case FAIL_USER:
            return { 
              ...state, 
              isLoadUser: false, // ✅ ARRÊTER LE LOADING en cas d'erreur
              errors: payload,
              selectedUser: null
            };
  
        default:
            return state;
    }
  }
  
  export default adminReducer;