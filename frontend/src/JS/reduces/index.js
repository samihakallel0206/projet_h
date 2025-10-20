import { combineReducers } from 'redux'
import authReducer from './AuthReducer'
import adminReducer from './AdminReducer'

const rootReducer = combineReducers({
    authReducer, 
    adminReducer,
});

export default rootReducer;

