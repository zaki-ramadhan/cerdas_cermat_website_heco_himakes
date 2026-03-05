<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('dashboard-stats', function ($user) {
    return $user->role === 'admin' || $user->role === 'super_admin';
});

Broadcast::channel('admin-notifications', function ($user) {
    return $user->role === 'admin' || $user->role === 'super_admin';
});
