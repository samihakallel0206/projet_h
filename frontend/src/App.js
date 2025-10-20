
import { Route, Routes } from 'react-router-dom';
import './App.css';
import Home from './pages/home/Home'
import Register from './pages/register/Register'
import Login from './pages/login/Login'
import Profile from './pages/profile/Profile'
import Error from './pages/error/Error'
import BarreNav from './components/barrenav/BarreNav';
import Footer from './components/footer/Footer';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { current } from './JS/actions/AuthAction';
import DashboardUsers from './pages/dashboard/DashboardUsers';
import UserProfileAdmin from './pages/profile/UserProfileAdmin';
import Chat from './pages/chat/ChatPage'; // ✅ AJOUT: Import du composant Chat

function App() {
  const dispatch = useDispatch();
  const {isAuth, user} = useSelector(state => state.authReducer)
  
  const isAdmin = user?.role === 'admin'

  
  useEffect(() => {
    if (localStorage.getItem("token")) {
      dispatch(current());
    }
  }, [dispatch]);
  
  return (
    <div className="App">
      <BarreNav/>
     
     <Routes>
      <Route path='/' element={<Home/>}/>
      
      {/* ✅ AJOUT: Route Chat - accessible seulement si authentifié */}
      {isAuth && (
        <Route path='/chat' element={<Chat/>}/>
      )}
      
      {/* Routes admin */}
      {isAdmin && (
        <>
          <Route path='/admin' element={<DashboardUsers/>}/>
          <Route path='/admin/profile/:userId' element={<UserProfileAdmin/>}/>
        </>
      )}
      
      {/* Route profil utilisateur normal */}
      {isAuth ? (
        <Route path='/profile' element={<Profile/>}/>
      ) : (
        <>
          <Route path='/login' element={<Login/>}/>
          <Route path='/register' element={<Register/>}/>
        </>
      )}

      <Route path='/*' element={<Error/>}/> 
     </Routes>

     <Footer/>
    </div>
  );
}

export default App;
