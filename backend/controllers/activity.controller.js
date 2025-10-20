const Activity = require("../models/Activity");
const User = require("../models/User");

// Créer une nouvelle activité
exports.createActivity = async (req, res) => {
    try {
        // Extraction des données du corps de la requête
        const {
            main_activity_type,
            sub_activity_type,
            start_date,
            start_time,
            end_date,
            end_time,
            duration_minutes,
            activity_subject,
            description,
            uploads,
            notes,
            authorized_viewers,
            visibility,
            is_published
        } = req.body;

        // Vérifier si l'utilisateur existe
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ errors: [{ msg: "Utilisateur non trouvé" }] });
        }

        // Gestion spéciale pour les tâches administratives
        let administrative_day_key = null;
        if (main_activity_type === 'administratif') {
            const dateString = new Date(start_date).toISOString().split('T')[0];
            administrative_day_key = `${req.user.id}_${dateString}_administratif`;
            
            // Vérifier s'il existe déjà une activité administrative pour ce jour
            const existingAdminActivity = await Activity.findOne({ 
                administrative_day_key: administrative_day_key 
            });
            
            if (existingAdminActivity) {
                return res.status(400).json({ 
                    errors: [{ 
                        msg: "Une activité administrative existe déjà pour cette journée. Veuillez modifier l'activité existante." 
                    }] 
                });
            }
        }

        // Calculer la durée si non fournie
        let calculatedDuration = duration_minutes;
        if (!duration_minutes && start_date && end_date && start_time && end_time) {
            const startDateTime = new Date(`${start_date}T${start_time}`);
            const endDateTime = new Date(`${end_date}T${end_time}`);
            calculatedDuration = Math.round((endDateTime - startDateTime) / (1000 * 60)); // en minutes
        }

        // Création de la nouvelle activité
        const newActivity = new Activity({
            user: req.user.id,
            main_activity_type,
            sub_activity_type,
            start_date,
            start_time,
            end_date,
            end_time,
            duration_minutes: calculatedDuration || 0,
            activity_subject,
            description,
            uploads: uploads || [],
            notes,
            authorized_viewers: authorized_viewers || [],
            visibility: visibility || 'privé',
            is_published: is_published || false,
            administrative_day_key,
            engagement_metrics: {
                likes_count: 0,
                comments_count: 0,
                views_count: 0
            }
        });

        await newActivity.save();

        // Populer les données utilisateur pour la réponse
        await newActivity.populate('user', 'name email_address profile_picture id_number current_career_plan grade');
        await newActivity.populate('authorized_viewers', 'name email_address profile_picture');

        res.status(201).json({
            success: [{ msg: "Activité créée avec succès" }],
            activity: newActivity
        });

    } catch (error) {
        console.error("Create activity error:", error);
        
        // Gestion spécifique des erreurs de clé unique (administratif)
        if (error.code === 11000 && error.keyPattern.administrative_day_key) {
            return res.status(400).json({ 
                errors: [{ 
                    msg: "Une activité administrative existe déjà pour cette journée" 
                }] 
            });
        }
        
        res.status(400).json({ 
            errors: [{ msg: "Impossible de créer l'activité" }], 
            error: error.message 
        });
    }
};

// Récupérer toutes les activités de l'utilisateur connecté
exports.getMyActivities = async (req, res) => {
    try {
        const { page = 1, limit = 10, type, start_date, end_date } = req.query;
        
        const query = { user: req.user.id };
        
        // Filtres optionnels
        if (type) query.main_activity_type = type;
        if (start_date && end_date) {
            query.start_date = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        }

        const activities = await Activity.find(query)
            .populate('user', 'name profile_picture id_number current_career_plan grade')
            .populate('authorized_viewers', 'name profile_picture')
            .populate('likes.user', 'name profile_picture')
            .populate('comments.user', 'name profile_picture')
            .populate('comments.replies.user', 'name profile_picture')
            .sort({ start_date: -1, createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Activity.countDocuments(query);

        res.status(200).json({
            success: true,
            activities: activities,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            totalActivities: total
        });

    } catch (error) {
        console.error("Get my activities error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la récupération des activités" }] });
    }
};

// Récupérer les activités publiques et partagées
exports.getFeedActivities = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        
        const query = {
            is_published: true,
            $or: [
                { visibility: 'public' },
                { visibility: 'utilisateurs_autorisés', authorized_viewers: req.user.id },
                { user: req.user.id } // L'utilisateur voit toujours ses propres activités
            ]
        };

        const activities = await Activity.find(query)
            .populate('user', 'name profile_picture id_number current_career_plan grade')
            .populate('authorized_viewers', 'name profile_picture')
            .populate('likes.user', 'name profile_picture')
            .populate('comments.user', 'name profile_picture')
            .populate('comments.replies.user', 'name profile_picture')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Activity.countDocuments(query);

        res.status(200).json({
            success: true,
            activities: activities,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            totalActivities: total
        });

    } catch (error) {
        console.error("Get feed activities error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la récupération du fil d'activités" }] });
    }
};

// Récupérer une activité par ID
exports.getActivityById = async (req, res) => {
    try {
        const activity = await Activity.findById(req.params.id)
            .populate('user', 'name profile_picture id_number current_career_plan grade')
            .populate('authorized_viewers', 'name profile_picture')
            .populate('likes.user', 'name profile_picture')
            .populate('comments.user', 'name profile_picture')
            .populate('comments.replies.user', 'name profile_picture');

        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier les permissions de visualisation
        const canView = 
            activity.user._id.toString() === req.user.id ||
            activity.visibility === 'public' ||
            (activity.visibility === 'utilisateurs_autorisés' && 
             activity.authorized_viewers.some(viewer => viewer._id.toString() === req.user.id));

        if (!canView) {
            return res.status(403).json({ errors: [{ msg: "Accès non autorisé à cette activité" }] });
        }

        // Incrémenter le compteur de vues
        activity.engagement_metrics.views_count += 1;
        await activity.save();

        res.status(200).json({
            success: true,
            activity: activity
        });

    } catch (error) {
        console.error("Get activity by ID error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la récupération de l'activité" }] });
    }
};

// Mettre à jour une activité
exports.updateActivity = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Vérifier si l'activité existe
        const activityToUpdate = await Activity.findById(id);
        if (!activityToUpdate) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier les permissions : soit propriétaire, soit admin
        const isOwner = activityToUpdate.user.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';
        
        if (!isOwner && !isAdmin) {
            return res.status(403).json({ errors: [{ msg: "Pas le droit de modifier cette activité" }] });
        }

        // Gestion spéciale pour la mise à jour des activités administratives
        if (req.body.main_activity_type === 'administratif' || activityToUpdate.main_activity_type === 'administratif') {
            const start_date = req.body.start_date || activityToUpdate.start_date;
            const dateString = new Date(start_date).toISOString().split('T')[0];
            const new_administrative_day_key = `${req.user.id}_${dateString}_administratif`;
            
            // Vérifier les conflits de clé unique
            if (new_administrative_day_key !== activityToUpdate.administrative_day_key) {
                const existingAdminActivity = await Activity.findOne({ 
                    administrative_day_key: new_administrative_day_key,
                    _id: { $ne: id }
                });
                
                if (existingAdminActivity) {
                    return res.status(400).json({ 
                        errors: [{ 
                            msg: "Une activité administrative existe déjà pour cette journée" 
                        }] 
                    });
                }
                
                req.body.administrative_day_key = new_administrative_day_key;
            }
        }

        // Mettre à jour l'activité
        const updatedActivity = await Activity.findByIdAndUpdate(
            id, 
            req.body, 
            { new: true, runValidators: true }
        )
        .populate('user', 'name profile_picture id_number current_career_plan grade')
        .populate('authorized_viewers', 'name profile_picture')
        .populate('likes.user', 'name profile_picture')
        .populate('comments.user', 'name profile_picture')
        .populate('comments.replies.user', 'name profile_picture');

        res.status(200).json({
            success: [{ msg: "Activité mise à jour avec succès" }],
            activity: updatedActivity
        });

    } catch (error) {
        console.error("Update activity error:", error);
        
        // Gestion spécifique des erreurs de clé unique
        if (error.code === 11000 && error.keyPattern.administrative_day_key) {
            return res.status(400).json({ 
                errors: [{ 
                    msg: "Une activité administrative existe déjà pour cette journée" 
                }] 
            });
        }
        
        res.status(400).json({ 
            errors: [{ msg: "Impossible de mettre à jour l'activité" }], 
            error: error.message 
        });
    }
};

// Supprimer une activité
exports.deleteActivity = async (req, res) => {
    try {
        const activityId = req.params.id;

        // Vérifier si l'activité existe
        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier les permissions : soit propriétaire, soit admin
        const isOwner = activity.user.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';
        
        if (!isOwner && !isAdmin) {
            return res.status(403).json({ errors: [{ msg: "Pas le droit de supprimer cette activité" }] });
        }

        await Activity.findByIdAndDelete(activityId);

        res.status(200).json({
            success: [{ msg: "Activité supprimée avec succès" }]
        });

    } catch (error) {
        console.error("Delete activity error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la suppression de l'activité" }] });
    }
};

// Gestion des likes
exports.likeActivity = async (req, res) => {
    try {
        const activityId = req.params.id;

        // Vérifier si l'activité existe
        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier les permissions de visualisation
        const canView = 
            activity.user.toString() === req.user.id ||
            activity.visibility === 'public' ||
            (activity.visibility === 'utilisateurs_autorisés' && 
             activity.authorized_viewers.some(viewer => viewer.toString() === req.user.id));

        if (!canView) {
            return res.status(403).json({ errors: [{ msg: "Accès non autorisé à cette activité" }] });
        }

        // Vérifier si l'utilisateur a déjà liké
        const alreadyLiked = activity.likes.some(like => 
            like.user.toString() === req.user.id
        );

        if (alreadyLiked) {
            // Retirer le like
            activity.likes = activity.likes.filter(like => 
                like.user.toString() !== req.user.id
            );
        } else {
            // Ajouter le like
            activity.likes.push({
                user: req.user.id,
                liked_at: new Date()
            });
        }

        // Mettre à jour le compteur
        activity.engagement_metrics.likes_count = activity.likes.length;
        await activity.save();

        // Populer les données pour la réponse
        await activity.populate('likes.user', 'name profile_picture');

        res.status(200).json({
            success: [{ msg: alreadyLiked ? "Like retiré" : "Activité likée" }],
            activity: activity,
            liked: !alreadyLiked
        });

    } catch (error) {
        console.error("Like activity error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors du like" }] });
    }
};

// Ajouter un commentaire
exports.addComment = async (req, res) => {
    try {
        const activityId = req.params.id;
        const { content } = req.body;

        if (!content || content.trim() === '') {
            return res.status(400).json({ errors: [{ msg: "Le contenu du commentaire est requis" }] });
        }

        // Vérifier si l'activité existe
        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier les permissions de visualisation
        const canView = 
            activity.user.toString() === req.user.id ||
            activity.visibility === 'public' ||
            (activity.visibility === 'utilisateurs_autorisés' && 
             activity.authorized_viewers.some(viewer => viewer.toString() === req.user.id));

        if (!canView) {
            return res.status(403).json({ errors: [{ msg: "Accès non autorisé à cette activité" }] });
        }

        // Ajouter le commentaire
        activity.comments.push({
            user: req.user.id,
            content: content.trim(),
            commented_at: new Date(),
            replies: []
        });

        // Mettre à jour le compteur
        activity.engagement_metrics.comments_count = activity.comments.length;
        await activity.save();

        // Populer les données pour la réponse
        await activity.populate('comments.user', 'name profile_picture');
        const newComment = activity.comments[activity.comments.length - 1];

        res.status(201).json({
            success: [{ msg: "Commentaire ajouté avec succès" }],
            comment: newComment,
            activity: activity
        });

    } catch (error) {
        console.error("Add comment error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de l'ajout du commentaire" }] });
    }
};

// Répondre à un commentaire
exports.replyToComment = async (req, res) => {
    try {
        const { activityId, commentIndex } = req.params;
        const { content } = req.body;

        if (!content || content.trim() === '') {
            return res.status(400).json({ errors: [{ msg: "Le contenu de la réponse est requis" }] });
        }

        // Vérifier si l'activité existe
        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier si le commentaire existe
        if (!activity.comments[commentIndex]) {
            return res.status(404).json({ errors: [{ msg: "Commentaire non trouvé" }] });
        }

        // Vérifier les permissions de visualisation
        const canView = 
            activity.user.toString() === req.user.id ||
            activity.visibility === 'public' ||
            (activity.visibility === 'utilisateurs_autorisés' && 
             activity.authorized_viewers.some(viewer => viewer.toString() === req.user.id));

        if (!canView) {
            return res.status(403).json({ errors: [{ msg: "Accès non autorisé à cette activité" }] });
        }

        // Ajouter la réponse
        activity.comments[commentIndex].replies.push({
            user: req.user.id,
            content: content.trim(),
            replied_at: new Date()
        });

        await activity.save();

        // Populer les données pour la réponse
        await activity.populate('comments.user', 'name profile_picture');
        await activity.populate('comments.replies.user', 'name profile_picture');

        res.status(201).json({
            success: [{ msg: "Réponse ajoutée avec succès" }],
            comment: activity.comments[commentIndex],
            activity: activity
        });

    } catch (error) {
        console.error("Reply to comment error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de l'ajout de la réponse" }] });
    }
};

// Supprimer un commentaire
exports.deleteComment = async (req, res) => {
    try {
        const { activityId, commentIndex } = req.params;

        // Vérifier si l'activité existe
        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ errors: [{ msg: "Activité non trouvée" }] });
        }

        // Vérifier si le commentaire existe
        if (!activity.comments[commentIndex]) {
            return res.status(404).json({ errors: [{ msg: "Commentaire non trouvé" }] });
        }

        const comment = activity.comments[commentIndex];

        // Vérifier les permissions : soit propriétaire du commentaire, soit propriétaire de l'activité, soit admin
        const isCommentOwner = comment.user.toString() === req.user.id;
        const isActivityOwner = activity.user.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';

        if (!isCommentOwner && !isActivityOwner && !isAdmin) {
            return res.status(403).json({ errors: [{ msg: "Pas le droit de supprimer ce commentaire" }] });
        }

        // Supprimer le commentaire
        activity.comments.splice(commentIndex, 1);

        // Mettre à jour le compteur
        activity.engagement_metrics.comments_count = activity.comments.length;
        await activity.save();

        res.status(200).json({
            success: [{ msg: "Commentaire supprimé avec succès" }],
            activity: activity
        });

    } catch (error) {
        console.error("Delete comment error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la suppression du commentaire" }] });
    }
};

// Récupérer les statistiques des activités
exports.getActivityStats = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        const matchStage = { user: req.user.id };
        
        // Filtres de date
        if (start_date && end_date) {
            matchStage.start_date = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        }

        const stats = await Activity.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$main_activity_type',
                    count: { $sum: 1 },
                    total_duration: { $sum: '$duration_minutes' },
                    avg_duration: { $avg: '$duration_minutes' }
                }
            },
            {
                $project: {
                    activity_type: '$_id',
                    count: 1,
                    total_duration: 1,
                    avg_duration: { $round: ['$avg_duration', 2] },
                    _id: 0
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Statistiques générales
        const totalActivities = await Activity.countDocuments(matchStage);
        const totalDuration = await Activity.aggregate([
            { $match: matchStage },
            { $group: { _id: null, total: { $sum: '$duration_minutes' } } }
        ]);

        res.status(200).json({
            success: true,
            stats: stats,
            summary: {
                total_activities: totalActivities,
                total_duration_minutes: totalDuration[0]?.total || 0,
                period: {
                    start_date: start_date || 'all',
                    end_date: end_date || 'all'
                }
            }
        });

    } catch (error) {
        console.error("Get activity stats error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la récupération des statistiques" }] });
    }
};

// Rechercher des activités
exports.searchActivities = async (req, res) => {
    try {
        const { q, type, page = 1, limit = 10 } = req.query;
        
        const query = { user: req.user.id };
        
        // Filtre par type
        if (type) query.main_activity_type = type;
        
        // Recherche textuelle
        if (q) {
            query.$or = [
                { activity_subject: { $regex: q, $options: 'i' } },
                { description: { $regex: q, $options: 'i' } },
                { sub_activity_type: { $regex: q, $options: 'i' } },
                { notes: { $regex: q, $options: 'i' } }
            ];
        }

        const activities = await Activity.find(query)
            .populate('user', 'name profile_picture id_number current_career_plan grade')
            .populate('authorized_viewers', 'name profile_picture')
            .sort({ start_date: -1, createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Activity.countDocuments(query);

        res.status(200).json({
            success: true,
            activities: activities,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            totalResults: total,
            searchQuery: q
        });

    } catch (error) {
        console.error("Search activities error:", error);
        res.status(500).json({ errors: [{ msg: "Erreur lors de la recherche" }] });
    }
};