const express = require('express');
const {
    createActivity,
    getMyActivities,
    getFeedActivities,
    getActivityById,
    updateActivity,
    deleteActivity,
    likeActivity,
    addComment,
    replyToComment,
    deleteComment,
    getActivityStats,
    searchActivities
} = require('../controllers/activity.controller');
const isAuth = require('../middleware/isAuth');
const {
    canAccessActivity,
    isActivityOwner,
    validateActivityData,
    validateUploads,
    canComment
} = require('../../backend/middleware/activity.middleware');

const router = express.Router();

// Routes pour la gestion des activités
router.post('/create', isAuth, validateActivityData, validateUploads, createActivity);
router.get('/my-activities', isAuth, getMyActivities);
router.get('/feed', isAuth, getFeedActivities);
router.get('/search', isAuth, searchActivities);
router.get('/stats', isAuth, getActivityStats);

// Routes pour une activité spécifique
router.get('/:id', isAuth, canAccessActivity, getActivityById);
router.put('/:id', isAuth, isActivityOwner, validateActivityData, validateUploads, updateActivity);
router.delete('/:id', isAuth, isActivityOwner, deleteActivity);

// Routes pour l'interaction sociale
router.post('/:id/like', isAuth, canAccessActivity, likeActivity);
router.post('/:id/comment', isAuth, canComment, addComment);
router.post('/:activityId/comment/:commentIndex/reply', isAuth, canComment, replyToComment);
router.delete('/:activityId/comment/:commentIndex', isAuth, canComment, deleteComment);

module.exports = router;